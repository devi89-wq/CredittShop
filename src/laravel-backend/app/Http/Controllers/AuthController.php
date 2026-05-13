<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserApiToken;
use App\Models\UserProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        $userKey = $user->creditShopUserKey();
        UserProfile::firstOrCreate(
            ['user_key' => $userKey],
            ['name' => $user->name, 'email' => $user->email],
        );

        $plainToken = Str::random(64);
        UserApiToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addDays(365),
        ]);

        return response()->json($this->authPayload($plainToken, $user), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials.'], 422);
        }

        UserProfile::firstOrCreate(
            ['user_key' => $user->creditShopUserKey()],
            ['name' => $user->name, 'email' => $user->email],
        );

        $plainToken = Str::random(64);
        UserApiToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addDays(365),
        ]);

        return response()->json($this->authPayload($plainToken, $user));
    }

    public function logout(Request $request): JsonResponse
    {
        $bearer = $request->bearerToken();
        if ($bearer) {
            UserApiToken::query()
                ->where('token_hash', hash('sha256', $bearer))
                ->delete();
        }

        return response()->json(['ok' => true]);
    }

    public function me(Request $request): JsonResponse
    {
        $userKey = UserApiToken::resolveUserKeyFromBearer($request);
        if ($userKey === null) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $id = (int) substr($userKey, 1);
        $user = User::query()->find($id);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'userKey' => $user->creditShopUserKey(),
        ]);
    }

    /**
     * @return array{token: string, userKey: string, user: array{id: int, name: string, email: string}}
     */
    private function authPayload(string $plainToken, User $user): array
    {
        return [
            'token' => $plainToken,
            'userKey' => $user->creditShopUserKey(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ];
    }
}
