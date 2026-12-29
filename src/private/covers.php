<?php
// The original client only accepts its own preset names and upload: keys.
// Keep that value intact. A separate namespaced record stores only a URL.
function validCoverKey(string $key): bool {return preg_match('/^upload:[a-f0-9]{32}$/D',$key)===1;}
function externalCover(array $data): string {
    $url=inputText($data,'cover_url',2048,false);
    if ($url==='') return '';
    $parts=parse_url($url);
    if (!filter_var($url,FILTER_VALIDATE_URL) || ($parts['scheme']??'')!=='https'
        || isset($parts['user']) || isset($parts['port']) || !str_contains($parts['host']??'','.')
        || filter_var($parts['host'],FILTER_VALIDATE_IP) || str_contains($url,'\\')) fail('Inserisci un URL HTTPS pubblico.');
    return $url;
}
function saveUrl(int $id,int $uid,string $url): void {
    $key="url3:$id";
    if ($url==='') query('DELETE FROM fil_v2.cover_images WHERE key=? AND user_id=?',[$key,$uid]);
    else query('INSERT INTO fil_v2.cover_images(key,user_id,image_data) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET image_data=excluded.image_data WHERE cover_images.user_id=excluded.user_id',[$key,$uid,$url]);
}
