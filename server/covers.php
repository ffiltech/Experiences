<?php
function validCoverKey(string $key): bool {return preg_match('/^upload:[a-f0-9]{32}$/D',$key)===1;}
function storeCover(string $encoded,int $uid): string {
    if(strlen($encoded)>950000)fail('La foto è troppo grande. Scegli una foto più piccola.',413);
    $bytes=base64_decode($encoded,true);
    if($bytes===false||strlen($bytes)>700000)fail('Foto non valida o troppo grande.');
    $info=@getimagesizefromstring($bytes);
    if(!$info||$info[2]!==IMAGETYPE_JPEG||$info[0]<1||$info[1]<1||$info[0]>2000||$info[1]>2000)fail('Carica una foto JPEG, PNG o WebP valida.');
    $key='upload:'.bin2hex(random_bytes(16));
    query('INSERT INTO fil_v2.cover_images(key,user_id,image_data) VALUES (?,?,?)',[$key,$uid,$encoded]);
    return $key;
}
function removeUnusedCover(string $key): void {
    if(validCoverKey($key))query('DELETE FROM fil_v2.cover_images WHERE key=? AND NOT EXISTS (SELECT 1 FROM fil_v2.trips WHERE cover=?)',[$key,$key]);
}
