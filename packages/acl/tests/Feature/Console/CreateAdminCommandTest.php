<?php

namespace KusikusiCMS\Acl\Tests\Feature\Console;

use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use KusikusiCMS\Acl\Abilities;
use KusikusiCMS\Acl\Tests\Fixtures\User;
use KusikusiCMS\Acl\Tests\Fixtures\UserWithoutRoles;
use KusikusiCMS\Acl\Tests\TestCase;
use KusikusiCMS\Models\Entity;

class CreateAdminCommandTest extends TestCase
{
    protected function defineEnvironment($app): void
    {
        parent::defineEnvironment($app);
        $app['config']->set('auth.providers.users.model', User::class);
    }

    public function test_it_creates_a_super_admin(): void
    {
        $this->artisan('k:acl:create-admin', ['--email' => 'ada@example.com', '--name' => 'Ada', '--password' => 'secret-pass', '--no-interaction' => true])
            ->assertSuccessful();

        $user = User::query()->where('email', 'ada@example.com')->firstOrFail();
        $this->assertSame('Ada', $user->name);
        $this->assertTrue(Hash::check('secret-pass', $user->password));
        $this->assertTrue($user->hasRole('admin'));
        $this->assertTrue(Gate::forUser($user)->allows(Abilities::MANAGE_ROLES));

        Entity::create(['id' => 'home']);
        $this->assertTrue(Gate::forUser($user)->allows('update', Entity::query()->findOrFail('home')));
    }

    public function test_it_promotes_an_existing_user_without_changing_its_password(): void
    {
        $user = User::query()->forceCreate(['name' => 'Ada', 'email' => 'ada@example.com', 'password' => 'old']);

        $this->artisan('k:acl:create-admin', ['--email' => 'ada@example.com', '--role' => 'root', '--no-interaction' => true])->assertSuccessful();

        $this->assertSame(1, User::query()->count());
        $this->assertSame('old', $user->fresh()->password);
        $this->assertTrue($user->fresh()->hasRole('root'));
    }

    public function test_a_new_user_needs_a_password_when_not_interactive(): void
    {
        $this->artisan('k:acl:create-admin', ['--email' => 'ada@example.com', '--no-interaction' => true])->assertFailed();

        $this->assertSame(0, User::query()->count());
    }

    public function test_it_fails_when_the_user_model_has_no_roles(): void
    {
        config(['auth.providers.users.model' => UserWithoutRoles::class]);

        $this->artisan('k:acl:create-admin', ['--email' => 'ada@example.com', '--password' => 'x', '--no-interaction' => true])->assertFailed();
    }
}
