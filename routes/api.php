<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\MaintenanceController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PlaystationController;
use App\Http\Controllers\Api\RentalController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Admin + Petugas
    Route::apiResource('customers', CustomerController::class);
    Route::get('/playstations', [PlaystationController::class, 'index']);
    Route::get('/playstations/{playstation}', [PlaystationController::class, 'show']);

    Route::get('/rentals', [RentalController::class, 'index']);
    Route::post('/rentals', [RentalController::class, 'store']);
    Route::get('/rentals/{rental}', [RentalController::class, 'show']);
    Route::put('/rentals/{rental}', [RentalController::class, 'update']);
    Route::delete('/rentals/{rental}', [RentalController::class, 'destroy']);
    Route::put('/rentals/{rental}/return', [RentalController::class, 'returnUnit']);
    Route::put('/rentals/{rental}/cancel', [RentalController::class, 'cancel']);

    Route::apiResource('payments', PaymentController::class);

    // Admin saja
    Route::middleware('role:admin')->group(function () {
        Route::post('/playstations', [PlaystationController::class, 'store']);
        Route::put('/playstations/{playstation}', [PlaystationController::class, 'update']);
        Route::delete('/playstations/{playstation}', [PlaystationController::class, 'destroy']);

        Route::apiResource('maintenance', MaintenanceController::class)->parameters(['maintenance' => 'maintenance']);
        Route::apiResource('users', UserController::class);
        Route::get('/reports', [ReportController::class, 'index']);
    });
});
