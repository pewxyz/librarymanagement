<?php

use Illuminate\Support\Facades\Route;

test('returns a successful response', function () {
    $response = $this->get(route('home'));

    $response->assertOk();
});

test('uses the forwarded HTTPS scheme from Render', function () {
    Route::get('/proxy-scheme', fn () => response()->json(['url' => url('/')]));

    $response = $this->withHeader('X-Forwarded-Proto', 'https')
        ->get('/proxy-scheme');

    $response->assertOk();
    expect(parse_url($response->json('url'), PHP_URL_SCHEME))->toBe('https');
});
