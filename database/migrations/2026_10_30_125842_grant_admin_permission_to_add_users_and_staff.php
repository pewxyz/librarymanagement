<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    private const BACKUP_TABLE = 'admin_create_permission_grants';

    private const PERMISSIONS = ['add users', 'add staff'];

    /**
     * Grant Admin the ability to create student and staff accounts.
     */
    public function up(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');
        $roleKey = $columnNames['role_pivot_key'] ?? 'role_id';
        $permissionKey = $columnNames['permission_pivot_key'] ?? 'permission_id';
        $adminRoleId = DB::table($tableNames['roles'])
            ->where('name', 'Admin')
            ->value('id');

        Schema::create(self::BACKUP_TABLE, function (Blueprint $table): void {
            $table->unsignedBigInteger('role_id');
            $table->unsignedBigInteger('permission_id');
            $table->primary(['role_id', 'permission_id']);
        });

        if ($adminRoleId === null) {
            return;
        }

        $permissionIds = DB::table($tableNames['permissions'])
            ->whereIn('name', self::PERMISSIONS)
            ->pluck('id');

        foreach ($permissionIds as $permissionId) {
            $grant = [
                $roleKey => $adminRoleId,
                $permissionKey => $permissionId,
            ];

            if (DB::table($tableNames['role_has_permissions'])->insertOrIgnore($grant) === 1) {
                DB::table(self::BACKUP_TABLE)->insert([
                    'role_id' => $adminRoleId,
                    'permission_id' => $permissionId,
                ]);
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    /**
     * Remove only the grants added by this migration.
     */
    public function down(): void
    {
        if (! Schema::hasTable(self::BACKUP_TABLE)) {
            return;
        }

        $tableNames = config('permission.table_names');
        $roleKey = config('permission.column_names.role_pivot_key') ?? 'role_id';
        $permissionKey = config('permission.column_names.permission_pivot_key') ?? 'permission_id';

        foreach (DB::table(self::BACKUP_TABLE)->get() as $grant) {
            DB::table($tableNames['role_has_permissions'])
                ->where($roleKey, $grant->role_id)
                ->where($permissionKey, $grant->permission_id)
                ->delete();
        }

        Schema::drop(self::BACKUP_TABLE);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
