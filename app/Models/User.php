<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string $name
 * @property string|null $avatar
 * @property string|null $student_id
 * @property string $email
 * @property string $role
 * @property string|null $contact_number
 * @property string|null $course_program
 * @property string|null $year_level
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'avatar', 'student_id', 'email', 'contact_number', 'course_program', 'year_level', 'password', 'role', 'is_active'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable, PasskeyAuthenticatable, SoftDeletes, TwoFactorAuthenticatable;

    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    public function hasAccountPermission(string $permission): bool
    {
        return $this->isSuperAdmin() || $this->getAccountPermissions()->contains('name', $permission);
    }

    /**
     * @return list<string>
     */
    public static function compatiblePermissionRoles(?string $accountRole): array
    {
        return match ($accountRole ?? 'user') {
            'super_admin' => ['Super Admin'],
            'admin' => ['Admin', 'Librarian/Staff', 'Viewer'],
            'staff' => ['Librarian/Staff', 'Viewer'],
            'user' => ['Viewer'],
            default => [],
        };
    }

    /**
     * Return direct permissions plus those configured for this account category.
     *
     * @return Collection<int, Permission>
     */
    public function getAccountPermissions(): Collection
    {
        if ($this->isSuperAdmin()) {
            return $this->getAllPermissions();
        }

        $this->loadMissing(['roles.permissions', 'permissions']);
        $rolePermissions = $this->roles
            ->whereIn('name', self::compatiblePermissionRoles($this->role))
            ->flatMap(fn (Role $role) => $role->permissions->map(fn (Permission $permission) => $permission));

        $permissions = $this->permissions
            ->map(fn (Permission $permission) => $permission)
            ->merge($rolePermissions)
            ->unique('id')
            ->values();

        return $permissions;
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, ['admin', 'super_admin'], true);
    }

    public function isStaff(): bool
    {
        return $this->role === 'staff';
    }

    /** Returns a human-readable role label for display in the UI. */
    public function getRoleLabel(): string
    {
        return match ($this->role) {
            'super_admin' => 'Super Administrator',
            'admin' => 'Administrator',
            'staff' => 'Staff',
            default => 'Student',
        };
    }

    /**
     * @return HasMany<Loan, $this>
     */
    public function loans(): HasMany
    {
        return $this->hasMany(Loan::class);
    }

    /**
     * Scope a query to apply search, role, and status filters.
     *
     * @param  array<string, mixed>  $filters
     * @return Builder<static>
     */
    public function scopeFilter(Builder $query, array $filters): Builder
    {
        // 1. Partial/full text search across name, email, and student_id
        $query->when($filters['search'] ?? null, function ($q, $search) {
            $term = trim((string) $search);
            if ($term !== '') {
                $q->where(function ($sub) use ($term) {
                    if (method_exists($sub, 'whereAny')) {
                        $sub->whereAny(['name', 'email', 'student_id'], 'LIKE', "%{$term}%");
                    } else {
                        $sub->where('name', 'LIKE', "%{$term}%")
                            ->orWhere('email', 'LIKE', "%{$term}%")
                            ->orWhere('student_id', 'LIKE', "%{$term}%");
                    }
                });
            }
        });

        // 2. Role filter matching both custom account role and Spatie roles
        $query->when($filters['role'] ?? null, function ($q, $role) {
            $role = (string) $role;
            if ($role !== '' && $role !== 'all') {
                $spatieRoleEquivalent = match ($role) {
                    'super_admin' => 'Super Admin',
                    'admin' => 'Admin',
                    'staff' => 'Librarian/Staff',
                    'user' => 'Viewer',
                    default => $role,
                };

                $q->where(function ($sub) use ($role, $spatieRoleEquivalent) {
                    $sub->where('role', $role)
                        ->orWhereHas('roles', fn ($sq) => $sq->where('name', $role)
                            ->orWhere('name', $spatieRoleEquivalent)
                        );
                });
            }
        });

        // 3. Status filter (active/inactive)
        $query->when($filters['status'] ?? null, function ($q, $status) {
            $status = (string) $status;
            if ($status === 'active') {
                $q->where('is_active', true);
            } elseif ($status === 'inactive') {
                $q->where('is_active', false);
            }
        });

        return $query;
    }

    protected static function booted(): void
    {
        static::created(function (User $user): void {
            $defaultRole = match ($user->role) {
                'super_admin' => 'Super Admin',
                'admin' => 'Admin',
                'staff' => 'Librarian/Staff',
                'user' => 'Viewer',
                default => null,
            };

            if ($defaultRole && class_exists(Role::class)) {
                try {
                    if (Role::where('name', $defaultRole)->where('guard_name', 'web')->exists()) {
                        if (! $user->hasRole($defaultRole)) {
                            $user->assignRole($defaultRole);
                        }
                    }
                } catch (\Throwable $e) {
                    // Ignore during early migrations or when tables not yet created
                }
            }
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }
}
