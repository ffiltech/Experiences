<?php
function suggestPlaces(array $data, array $config,int $uid): never {
    if(empty($config['google_maps_api_key'])||!function_exists('curl_init'))respond(['manual'=>true]);
    rateLimit('newexp-places',180,(string)$uid);
    $term=inputText($data,'term',150);
    $detail=!empty($data['detail']);
    $params=$detail?['place_id'=>$term,'fields'=>'name,formatted_address,geometry,address_component']:['input'=>$term];
    $params['language']=($_GET['lang']??'')==='en'?'en':'it';
    $params['key']=$config['google_maps_api_key']??'';
    $url='https://maps.googleapis.com/maps/api/place/'.($detail?'details':'autocomplete').'/json?'.http_build_query($params);
    $c=curl_init($url);
    curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>6,CURLOPT_CONNECTTIMEOUT=>3]);
    $r=json_decode(curl_exec($c)?:'{}',true);
    if(!in_array($r['status']??'',['OK','ZERO_RESULTS'],true))respond(['manual'=>true]);
    if($detail)respond(['place'=>$r['result']??null]);
    respond(['items'=>array_map(fn($p)=>['label'=>$p['description'],'id'=>$p['place_id']],$r['predictions']??[])]);
}
