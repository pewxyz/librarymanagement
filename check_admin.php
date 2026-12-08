<?php

use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Spatie\Permission\Models\Permission;

require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$rows = DB::table('model_has_permissions')->get();
echo 'Total direct permissions assigned across all models: '.$rows->count()."\n";
foreach ($rows as $row) {
    $perm = Permission::find($row->permission_id);
    $user = User::find($row->model_id);
    echo "User [{$user?->email}] (role={$user?->role}) has direct permission: {$perm?->name}\n";
}
