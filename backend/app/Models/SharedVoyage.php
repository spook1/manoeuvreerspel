<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SharedVoyage extends Model
{
    protected $fillable = ['token', 'user_id', 'snapshot'];
    protected $casts = ['snapshot' => 'array'];
}
