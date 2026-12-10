<?php

namespace KusikusiCMS\Acl\Console;

use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;
use KusikusiCMS\Acl\Acl;
use KusikusiCMS\Acl\Support\EntityPermission;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Spatie\Permission\Traits\HasRoles;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

class CreateAdminCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'kusikusicms:acl:create-admin
        {--name= : The name of the user}
        {--email= : The email of the user (an existing user is promoted, not duplicated)}
        {--password= : The password; required for a new user when not interactive}
        {--role=admin : The role to create and assign (default "admin")}
        {--guard= : The auth guard of the role (default from kusikusicms.acl.guard_name)}';

    protected $aliases = ['k:acl:create-admin'];

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create a user (or pick an existing one) with a super admin role: every entity permission and the manage permission';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $model = Acl::userModel();

        if ($model === null || ! in_array(HasRoles::class, class_uses_recursive($model), true)) {
            $this->components->error('The user model of the acl guard is missing or does not use Spatie\Permission\Traits\HasRoles.');

            return self::FAILURE;
        }

        $email = $this->value('email', 'What is the email of the user?');
        $roleName = trim((string) $this->option('role'));

        if ($email === '' || $roleName === '') {
            $this->components->error('An --email and a non empty --role are required.');

            return self::FAILURE;
        }

        /** @var Model|null $user */
        $user = $model::query()->where('email', $email)->first();

        if ($user === null) {
            $password = $this->newPassword();

            if ($password === null) {
                $this->components->error('A new user needs a --password when the command is not interactive.');

                return self::FAILURE;
            }

            $user = (new $model)->forceFill([
                'name' => $this->value('name', 'What is the name of the user?', 'Admin'),
                'email' => $email,
                'password' => Hash::make($password),
            ]);
            $user->save();
            $this->components->info("Created the user [{$email}].");
        } else {
            $this->components->info("The user [{$email}] already exists.");

            if (is_string($this->option('password')) && $this->option('password') !== '') {
                $user->forceFill(['password' => Hash::make((string) $this->option('password'))])->save();
                $this->components->info('Updated the password.');
            }
        }

        $guard = $this->guardName();
        $role = Role::findOrCreate($roleName, $guard);
        $role->givePermissionTo(
            Permission::findOrCreate(EntityPermission::make(['*'], ['*'], ['*'])->name(), $guard),
            Permission::findOrCreate(Acl::managePermission(), $guard),
        );
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $user->assignRole($role);

        $this->components->info("[{$email}] has the role [{$roleName}]: every action on every entity, and [".Acl::managePermission().'].');

        return self::SUCCESS;
    }

    /**
     * An option value, or the answer to a text prompt ($default when not interactive).
     */
    protected function value(string $option, string $label, string $default = ''): string
    {
        $value = $this->option($option);

        if (is_string($value) && trim($value) !== '') {
            return trim($value);
        }

        return $this->input->isInteractive() ? trim(text(label: $label, default: $default, required: true)) : $default;
    }

    /**
     * The password option or a hidden prompt; null when it cannot be asked.
     */
    protected function newPassword(): ?string
    {
        $value = $this->option('password');

        if (is_string($value) && $value !== '') {
            return $value;
        }

        return $this->input->isInteractive() ? password(label: 'Which password?', required: true) : null;
    }

    protected function guardName(): string
    {
        $guard = $this->option('guard');

        return is_string($guard) && trim($guard) !== '' ? trim($guard) : (string) config('kusikusicms.acl.guard_name', 'web');
    }
}
