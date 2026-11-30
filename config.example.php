<?php
return [
    'database_url' => getenv('DATABASE_URL') ?: '',
    'app_url' => 'http://localhost:8000',
    'nickname' => '',
    'contact_email' => '',
    'admin_email' => 'admin@example.invalid',
    'google_maps_api_key' => '',
    'carto_api_key' => '',
    'smtp' => ['host'=>'', 'port'=>587, 'username'=>'', 'password'=>'', 'from_email'=>'', 'from_name'=>'Experiences'],
];
