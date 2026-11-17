/*
 * 正式素材清单 / 正式素材マニフェスト
 * 游戏只会加载这里登记过的文件（因此缺少素材时不会出现 404）。
 * 把素材放进 assets/ 后，运行 `node tools/build-manifest.cjs` 自动更新，或手动把相对路径加进数组。
 * 例： 'assets/characters/shio/shio_casual_stand_smile.png', 'assets/bg/bg_station-dusk.webp'
 */
window.SHIO_ASSET_MANIFEST = [];
