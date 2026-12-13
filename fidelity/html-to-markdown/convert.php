<?php
// league/html-to-markdown over corpus/cases.json; prints its Markdown as JSON.
require __DIR__ . '/vendor/autoload.php';

use League\HTMLToMarkdown\Converter\TableConverter;
use League\HTMLToMarkdown\HtmlConverter;

$out = [];
foreach (json_decode(file_get_contents('corpus/cases.json'), true) as $case) {
    $converter = new HtmlConverter(['header_style' => 'atx', 'hard_break' => true]);
    $converter->getEnvironment()->addConverter(new TableConverter());
    try {
        $out[] = $converter->convert($case['html']);
    } catch (Throwable $error) {
        $out[] = 'ERROR ' . $error->getMessage();
    }
}
$version = Composer\InstalledVersions::getPrettyVersion('league/html-to-markdown');
echo json_encode(["league/html-to-markdown $version" => $out], JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_UNICODE);
