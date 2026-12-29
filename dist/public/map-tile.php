<?php
declare(strict_types=1);
$bootstrap=dirname(__DIR__).'/server/bootstrap.php';
require $bootstrap;
session_name('newexp_sid');
session_start(['read_and_close'=>true,'use_strict_mode'=>true,'use_only_cookies'=>true,'cookie_secure'=>true,'cookie_httponly'=>true,'cookie_path'=>rtrim(dirname($_SERVER['SCRIPT_NAME']),'/').'/']);
if(empty($_SESSION['uid'])||time()-($_SESSION['last_seen']??0)>1800){http_response_code(401);exit;}
header('X-Content-Type-Options: nosniff');
if($_SERVER['REQUEST_METHOD']!=='GET'){http_response_code(405);exit;}
$styles=['light'=>'rastertiles/voyager','dark'=>'dark_all'];
$style=$_GET['style']??'';
$z=filter_var($_GET['z']??null,FILTER_VALIDATE_INT);
$x=filter_var($_GET['x']??null,FILTER_VALIDATE_INT);
$y=filter_var($_GET['y']??null,FILTER_VALIDATE_INT);
if(!isset($styles[$style])||$z===false||$z<0||$z>20||$x===false||$y===false||$x<0||$y<0||$x>=2**$z||$y>=2**$z){http_response_code(400);exit;}
if(empty($config['carto_api_key'])||!function_exists('curl_init')){http_response_code(503);exit;}
$url='https://a.basemaps.cartocdn.com/'.$styles[$style]."/$z/$x/$y.png?key=".rawurlencode($config['carto_api_key']);
$curl=curl_init($url);
curl_setopt_array($curl,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>12,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
$bytes=curl_exec($curl);$status=curl_getinfo($curl,CURLINFO_HTTP_CODE);curl_close($curl);
if($status!==200||!is_string($bytes)||!str_starts_with($bytes,"\x89PNG\r\n\x1a\n")){http_response_code(502);header('Cache-Control: no-store');exit;}
header('Content-Type: image/png');header('Cache-Control: private, max-age=86400');echo $bytes;
