<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    private const BACKUP_TABLE = 'admin_permission_revocation_backups';

    private const REVOKED_PERMISSION_NAMES = [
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
        'view trash',
        'restore trash',
        'permanently delete trash',
        'empty trash',
    ];

    /**
     * Remove implicit account-management and trash access from Admin accounts.
     */
    public function up(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');
        $permissionKey = $columnNames['permission_pivot_key'] ?? 'permission_id';
        $roleKey = $columnNames['role_pivot_key'] ?? 'role_id';
        $modelKey = $columnNames['model_morph_key'] ?? 'model_id';
        $permissionIds = DB::table($tableNames['permissions'])
            ->whereIn('name', self::REVOKED_PERMISSION_NAMES)
            ->pluck('id');

        Schema::create(self::BACKUP_TABLE, function (Blueprint $table): void {
            $table->id();
            $table->string('grant_type');
            $table->unsignedBigInteger('subject_id');
            $table->unsignedBigInteger('permission_id');
            $table->string('model_type')->nullable();
            $table->unsignedBigInteger('team_id')->nullable();
        });

        if ($permissionIds->isEmpty()) {
            return;
        }

        $adminRoleIds = DB::table($tableNames['roles'])
            ->where('name', 'Admin')
            ->pluck('id');
        $roleGrants = DB::table($tableNames['role_has_permissions'])
            ->whereIn($roleKey, $adminRoleIds)
            ->whereIn($permissionKey, $permissionIds)
            ->get([$roleKey, $permissionKey]);

        foreach ($roleGrants as $grant) {
            DB::table(self::BACKUP_TABLE)->insert([
                'grant_type' => 'role',
                'subject_id' => $grant->{$roleKey},
                'permission_id' => $grant->{$permissionKey},
            ]);
        }

        DB::table($tableNames['role_has_permissions'])
            ->whereIn($roleKey, $adminRoleIds)
            ->whereIn($permissionKey, $permissionIds)
            ->delete();

        $adminUserIds = DB::table('users')
            ->where('role', 'admin')
            ->pluck('id');
        $modelHasPermissions = $tableNames['model_has_permissions'];
        $directGrantQuery = DB::table($modelHasPermissions)
            ->where('model_type', User::class)
            ->whereIn($modelKey, $adminUserIds)
            ->whereIn($permissionKey, $permissionIds);
        $modelColumns = [$permissionKey, $modelKey, 'model_type'];
        $hasTeams = (bool) config('permission.teams');
        $teamKey = $columnNames['team_foreign_key'] ?? 'team_id';

        if ($hasTeams) {
            $modelColumns[] = $teamKey;
        }

        foreach ($directGrantQuery->get($modelColumns) as $grant) {
            DB::table(self::BACKUP_TABLE)->insert([
                'grant_type' => 'user',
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
     * Restore the exact grants removed by this migration.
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
            if ($grant->grant_type === 'role') {
                DB::table($tableNames['role_has_permissions'])->insertOrIgnore([
                    $roleKey => $grant->subject_id,
                    $permissionKey => $grant->permission_id,
                ]);

                continue;
            }

            $modelGrant = [
                $permissionKey => $grant->permission_id,
                $modelKey => $grant->subject_id,
                'model_type' => $grant->model_type,
            ];

            if ($hasTeams) {
                $modelGrant[$teamKey] = $grant->team_id;
            }

            DB::table($tableNames['model_has_permissions'])->insertOrIgnore($modelGrant);
        }

        Schema::drop(self::BACKUP_TABLE);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
