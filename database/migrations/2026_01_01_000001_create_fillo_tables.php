<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $t) {
            $t->id();
            $t->string('customer_code', 20)->unique();
            $t->string('name')->index();
            $t->string('phone', 30)->index();
            $t->text('address')->nullable();
            $t->timestamps();
        });

        Schema::create('playstations', function (Blueprint $t) {
            $t->id();
            $t->string('ps_code', 20)->unique();
            $t->string('name');
            $t->enum('type', ['PS3', 'PS4', 'PS5'])->index();
            $t->decimal('price_per_hour', 12, 2);
            $t->enum('status', ['available', 'rented', 'maintenance'])->default('available')->index();
            $t->text('description')->nullable();
            $t->string('image')->nullable();
            $t->timestamps();
        });

        Schema::create('rentals', function (Blueprint $t) {
            $t->id();
            $t->string('rental_code', 30)->unique();
            $t->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $t->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $t->date('rental_date')->index();
            $t->dateTime('start_time');
            $t->dateTime('planned_end_time');
            $t->dateTime('actual_end_time')->nullable();
            $t->unsignedInteger('total_hours')->default(0);
            $t->decimal('total_price', 12, 2)->default(0);
            $t->enum('status', ['ongoing', 'completed', 'late', 'cancelled'])->default('ongoing')->index();
            $t->timestamps();
        });

        Schema::create('rental_details', function (Blueprint $t) {
            $t->id();
            $t->foreignId('rental_id')->constrained('rentals')->cascadeOnDelete();
            $t->foreignId('playstation_id')->constrained('playstations')->restrictOnDelete();
            $t->decimal('price_per_hour', 12, 2);
            $t->unsignedInteger('duration');
            $t->decimal('subtotal', 12, 2);
            $t->timestamps();
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('rental_id')->constrained('rentals')->cascadeOnDelete();
            $t->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $t->decimal('amount', 12, 2);
            $t->enum('payment_method', ['cash', 'transfer', 'qris']);
            $t->enum('payment_status', ['unpaid', 'paid', 'partial'])->default('partial');
            $t->dateTime('payment_date')->nullable()->index();
            $t->string('proof_image')->nullable();
            $t->timestamps();
        });

        Schema::create('maintenance', function (Blueprint $t) {
            $t->id();
            $t->foreignId('playstation_id')->constrained('playstations')->cascadeOnDelete();
            $t->text('description');
            $t->date('maintenance_date');
            $t->date('completed_date')->nullable();
            $t->decimal('cost', 12, 2)->default(0);
            $t->enum('status', ['scheduled', 'in_progress', 'completed'])->default('scheduled')->index();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('rental_details');
        Schema::dropIfExists('rentals');
        Schema::dropIfExists('playstations');
        Schema::dropIfExists('customers');
    }
};
