<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    private const BACKUP_TABLE = 'staff_account_permission_scope_backups';

    private const ALLOWED_PERMISSIONS = ['view users', 'add users'];

    private const ACCOUNT_MANAGEMENT_PERMISSIONS = [
        'view users',
        'add users',
        'edit users',
        'delete users',
        'view staff',
        'add staff',
        'edit staff',
        'delete staff',
        'view admins',
        'add admins',
        'edit admins',
        'delete admins',
    ];

    /**
     * Limit Staff account-management access to viewing and adding students.
     */
    public function up(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');
        $permissionKey = $columnNames['permission_pivot_key'] ?? 'permission_id';
        $roleKey = $columnNames['role_pivot_key'] ?? 'role_id';
        $modelKey = $columnNames['model_morph_key'] ?? 'model_id';
        $roleHasPermissions = $tableNames['role_has_permissions'];
        $modelHasPermissions = $tableNames['model_has_permissions'];
        $restrictedPermissions = array_values(array_diff(
            self::ACCOUNT_MANAGEMENT_PERMISSIONS,
            self::ALLOWED_PERMISSIONS,
        ));
        $permissionIds = DB::table($tableNames['permissions'])
            ->whereIn('name', self::ACCOUNT_MANAGEMENT_PERMISSIONS)
            ->pluck('id', 'name');

        Schema::create(self::BACKUP_TABLE, function (Blueprint $table): void {
            $table->id();
            $table->string('grant_type');
            $table->unsignedBigInteger('subject_id');
            $table->unsignedBigInteger('permission_id');
            $table->string('model_type')->nullable();
            $table->unsignedBigInteger('team_id')->nullable();
        });

        $staffRoleId = DB::table($tableNames['roles'])
            ->where('name', 'Librarian/Staff')
            ->value('id');

        if ($staffRoleId !== null) {
            $restrictedIds = collect($restrictedPermissions)
                ->map(fn (string $permission): ?int => $permissionIds->get($permission))
                ->filter()
                ->values();
            $existingStaffGrants = DB::table($roleHasPermissions)
                ->where($roleKey, $staffRoleId)
                ->whereIn($permissionKey, $restrictedIds)
                ->get([$roleKey, $permissionKey]);

            foreach ($existingStaffGrants as $grant) {
                DB::table(self::BACKUP_TABLE)->insert([
                    'grant_type' => 'role_removed',
                    'subject_id' => $grant->{$roleKey},
                    'permission_id' => $grant->{$permissionKey},
                ]);
            }

            DB::table($roleHasPermissions)
                ->where($roleKey, $staffRoleId)
                ->whereIn($permissionKey, $restrictedIds)
                ->delete();

            foreach (self::ALLOWED_PERMISSIONS as $permission) {
                $permissionId = $permissionIds->get($permission);
                if ($permissionId === null) {
                    continue;
                }

                $grant = [
                    $roleKey => $staffRoleId,
                    $permissionKey => $permissionId,
                ];

                if (DB::table($roleHasPermissions)->insertOrIgnore($grant) === 1) {
                    DB::table(self::BACKUP_TABLE)->insert([
                        'grant_type' => 'role_added',
                        'subject_id' => $staffRoleId,
                        'permission_id' => $permissionId,
                    ]);
                }
            }
        }

        $staffUserIds = User::query()->where('role', 'staff')->pluck('id');
        $restrictedIds = collect($restrictedPermissions)
            ->map(fn (string $permission): ?int => $permissionIds->get($permission))
            ->filter()
            ->values();
        $hasTeams = (bool) config('permission.teams');
        $teamKey = $columnNames['team_foreign_key'] ?? 'team_id';
        $directGrantQuery = DB::table($modelHasPermissions)
            ->where('model_type', User::class)
            ->whereIn($modelKey, $staffUserIds)
            ->whereIn($permissionKey, $restrictedIds);
        $directColumns = [$permissionKey, $modelKey, 'model_type'];

        if ($hasTeams) {
            $directColumns[] = $teamKey;
        }

        foreach ($directGrantQuery->get($directColumns) as $grant) {
            DB::table(self::BACKUP_TABLE)->insert([
                'grant_type' => 'user_removed',
                'subject_id' => $grant->{$modelKey},
                'permission_id' => $grant->{$permissionKey},
                'model_type' => $grant->model_type,
                'team_id' => $hasTeams ? $grant->{$teamKey} : null,
            ]);
        }

        $directGrantQuery->delete();

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    /**
     * Restore the grants changed by this migration.
     */
    public function down(): void
    {
        if (! Schema::hasTable(self::BACKUP_TABLE)) {
            return;
        }

        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');
        $permissionKey = $columnNames['permission_pivot_key'] ?? 'permission_id';
        $roleKey = $columnNames['role_pivot_key'] ?? 'role_id';
        $modelKey = $columnNames['model_morph_key'] ?? 'model_id';
        $hasTeams = (bool) config('permission.teams');
        $teamKey = $columnNames['team_foreign_key'] ?? 'team_id';

        foreach (DB::table(self::BACKUP_TABLE)->get() as $grant) {
            if ($grant->grant_type === 'role_added') {
                DB::table($tableNames['role_has_permissions'])
                    ->where($roleKey, $grant->subject_id)
                    ->where($permissionKey, $grant->permission_id)
                    ->delete();

                continue;
            }

            if ($grant->grant_type === 'role_removed') {
                DB::table($tableNames['role_has_permissions'])->insertOrIgnore([
                    $roleKey => $grant->subject_id,
                    $permissionKey => $grant->permission_id,
                ]);

                continue;
            }

            $directGrant = [
                $permissionKey => $grant->permission_id,
                $modelKey => $grant->subject_id,
                'model_type' => $grant->model_type,
            ];

            if ($hasTeams) {
                $directGrant[$teamKey] = $grant->team_id;
            }

            DB::table($tableNames['model_has_permissions'])->insertOrIgnore($directGrant);
        }

        Schema::drop(self::BACKUP_TABLE);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
