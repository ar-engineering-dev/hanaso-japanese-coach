// Large offline knowledge engine: curated lexicon + grammar templates compose
// thousands of phrases/intents deterministically (no network, no invention
// beyond the templates). Spanish keys are accent-folded; kana is the reading.
const foldKey = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const parse = s => Object.fromEntries(s.split(";").filter(Boolean).map(e => {
  const i = e.indexOf("="); return [foldKey(e.slice(0, i).trim()), e.slice(i + 1).trim()];
}));
export const LEXICON = {
comida: parse(`manzana=りんご;platano=バナナ;naranja=オレンジ;fresa=いちご;uva=ぶどう;pera=なし;melon=メロン;sandia=すいか;limon=レモン;melocoton=もも;cereza=さくらんぼ;piña=パイナップル;mango=マンゴー;aguacate=アボカド;tomate=トマト;patata=じゃがいも;cebolla=たまねぎ;zanahoria=にんじん;lechuga=レタス;pepino=きゅうり;pimiento=ピーマン;ajo=にんにく;seta=きのこ;arroz=ごはん;pan=パン;pasta=パスタ;fideos=めん;ramen=ラーメン;sushi=すし;sashimi=さしみ;tempura=てんぷら;miso=みそ;sopa=スープ;ensalada=サラダ;huevo=たまご;queso=チーズ;leche=ぎゅうにゅう;mantequilla=バター;yogur=ヨーグルト;helado=アイスクリーム;chocolate=チョコレート;galleta=クッキー;pastel=ケーキ;azucar=さとう;sal=しお;pimienta=こしょう;salsa=ソース;aceite=あぶら;vinagre=す;carne=にく;pollo=とりにく;cerdo=ぶたにく;ternera=ぎゅうにく;pescado=さかな;atun=まぐろ;salmon=さけ;gamba=えび;pulpo=たこ;calamar=いか;cangrejo=かに;ostra=かき;paella=パエリア;tortilla=トルティーヤ;jamon=ハム;chorizo=チョリソー;aceituna=オリーブ;fruta=くだもの;verdura=やさい;desayuno=あさごはん;almuerzo=ひるごはん;cena=ばんごはん;postre=デザート;merienda=おやつ;aperitivo=おつまみ;menu=メニュー;plato=りょうり;receta=レシピ;ingrediente=ざいりょう;sabor=あじ;picante=からい;dulce=あまい;salado=しょっぱい;amargo=にがい;acido=すっぱい;agua=みず;cafe=コーヒー;te=おちゃ;cerveza=ビール;vino=ワイン;zumo=ジュース;refresco=ジュース;sake=さけ;whisky=ウイスキー;botella=びん;vaso=コップ;taza=カップ`),
casa: parse(`casa=いえ;habitacion=へや;cocina=だいどころ;baño=トイレ;ducha=シャワー;bañera=おふろ;dormitorio=しんしつ;salon=リビング;puerta=ドア;ventana=まど;pared=かべ;suelo=ゆか;techo=てんじょう;escalera=かいだん;jardin=にわ;terraza=ベランダ;balcon=バルコニー;mesa=テーブル;silla=いす;sofa=ソファ;cama=ベッド;armario=たんす;estanteria=ほんだな;lampara=ランプ;espejo=かがみ;reloj=とけい;llave=かぎ;telefono=でんわ;ordenador=パソコン;movil=スマホ;television=テレビ;nevera=れいぞうこ;horno=オーブン;lavadora=せんたくき;aire acondicionado=エアコン;calefaccion=だんぼう;aspiradora=そうじき;plato hondo=おさら;cuchillo=ナイフ;tenedor=フォーク;cuchara=スプーン;palillos=はし;toalla=タオル;jabon=せっけん;champu=シャンプー;cepillo=ブラシ;ropa=ふく;camisa=シャツ;pantalon=ズボン;vestido=ワンピース;falda=スカート;zapato=くつ;calcetin=くつした;abrigo=コート;chaqueta=ジャケット;gorro=ぼうし;guante=てぶくろ;bufanda=マフラー;gafas=めがね;reloj de pulsera=うでどけい;bolso=かばん;mochila=リュック;paraguas=かさ;dinero=おかね;cartera=さいふ;tarjeta=カード;documento=しょるい;pasaporte=パスポート`),
cuerpo: parse(`cabeza=あたま;cuerpo=からだ;cara=かお;ojo=め;oreja=みみ;nariz=はな;boca=くち;diente=は;lengua=した;cuello=くび;hombro=かた;brazo=うで;mano=て;dedo=ゆび;pecho=むね;espalda=せなか;barriga=おなか;cadera=こし;pierna=あし;pie=あし;rodilla=ひざ;tobillo=あしくび;corazon=しんぞう;sangre=ち;hueso=ほね;piel=ひふ;musculo=きんにく;cerebro=のう;garganta=のど;estomago=い;higado=かんぞう;pulmon=はい;fiebre=ねつ;tos=せき;resfriado=かぜ;alergia=アレルギー;dolor=いたみ;medicina=くすり;pastilla=くすり;vacuna=ワクチン;herida=けが;quemadura=やけど;mareo=めまい;cansancio=つかれ;salud=けんこう;enfermedad=びょうき;medico=いしゃ;enfermera=かんごし;dentista=はいしゃ;hospital=びょういん;farmacia=やっきょく;clinica=クリニック;ambulancia=きゅうきゅうしゃ;ejercicio=うんどう;deporte=スポーツ;correr=ランニング;yoga=ヨガ;gimnasio=ジム;descanso=きゅうけい;sueño=すいみん;siesta=ひるね;peso=たいじゅう;altura=しんちょう;dieta=ダイエット`),
naturaleza: parse(`naturaleza=しぜん;arbol=き;flor=はな;cerezo=さくら;hoja=は;bosque=もり;montaña=やま;rio=かわ;lago=みずうみ;mar=うみ;playa=うみべ;isla=しま;volcan=かざん;nieve=ゆき;lluvia=あめ;viento=かぜ;nube=くも;cielo=そら;sol=たいよう;luna=つき;estrella=ほし;planeta=わくせい;tierra=ちきゅう;espacio=うちゅう;universo=うちゅう;agujero negro=ブラックホール;galaxia=ぎんが;cometa=すいせい;terremoto=じしん;tsunami=つなみ;tormenta=あらし;trueno=かみなり;relampago=いなずま;arcoiris=にじ;niebla=きり;hielo=こおり;fuego=ひ;aire=くうき;agua salada=かいすい;arena=すな;piedra=いし;roca=いわ;campo=はたけ;granja=のうじょう;parque=こうえん;jardin botanico=しょくぶつえん;zoo=どうぶつえん;acuario=すいぞくかん;animal=どうぶつ;perro=いぬ;gato=ねこ;pajaro=とり;pez=さかな;caballo=うま;vaca=うし;cerdo animal=ぶた;oveja=ひつじ;cabra=やぎ;conejo=うさぎ;raton=ねずみ;oso=くま;lobo=おおかみ;zorro=きつね;ciervo=しか;elefante=ぞう;leon=ライオン;tigre=トラ;mono=さる;panda=パンダ;koala=コアラ;pingüino=ペンギン;delfin=イルカ;ballena=くじら;tiburon=さめ;tortuga=かめ;serpiente=へび;rana=かえる;mariposa=ちょう;abeja=はち;hormiga=あり;araña=くも;dinosaurio=きょうりゅう;dragon=りゅう`),
ciudad: parse(`ciudad=まち;pueblo=むら;calle=みち;avenida=おおどおり;plaza=ひろば;puente=はし;edificio=たてもの;tienda=みせ;supermercado=スーパー;mercado=いちば;restaurante=レストラン;cafeteria=カフェ;bar=バー;hotel=ホテル;hostal=ホステル;oficina=かいしゃ;banco=ぎんこう;correo=ゆうびんきょく;escuela=がっこう;universidad=だいがく;biblioteca=としょかん;museo=はくぶつかん;cine=えいがかん;teatro=げきじょう;estadio=スタジアム;gimnasio municipal=たいいくかん;piscina=プール;playa urbana=うみべ;estacion=えき;aeropuerto=くうこう;puerto=みなと;parada=ていりゅうじょ;tren=でんしゃ;metro=ちかてつ;autobus=バス;taxi=タクシー;coche=くるま;bicicleta=じてんしゃ;moto=バイク;avion=ひこうき;barco=ふね;camion=トラック;carretera=どうろ;autopista=こうそくどうろ;semáforo=しんごう;mapa=ちず;direccion=じゅうしょ;esquina=かど;centro=ちゅうしん;barrio=ちく;capital=しゅと;pais=くに;frontera=こっきょう;templo=てら;santuario=じんじゃ;iglesia=きょうかい;castillo=しろ;torre=とう;palacio=きゅうでん;monumento=きねんひ;fuente=ふんすい`),
trabajo: parse(`trabajo=しごと;empresa=かいしゃ;jefe=じょうし;compañero=どうりょう;cliente=きゃく;reunion=かいぎ;proyecto=プロジェクト;informe=ほうこくしょ;correo electronico=メール;mensaje=メッセージ;llamada=でんわ;presentacion=プレゼン;contrato=けいやく;salario=きゅうりょう;vacaciones=きゅうか;horario=スケジュール;fecha limite=しめきり;objetivo=もくひょう;resultado=けっか;problema=もんだい;solucion=かいけつ;idea=アイデア;plan=けいかく;presupuesto=よさん;precio=ねだん;venta=うりあげ;compra=かいもの;mercado laboral=しじょう;negocio=ビジネス;industria=さんぎょう;tecnologia=ぎじゅつ;ordenador portatil=ノートパソコン;programa=プログラム;codigo=コード;software=ソフトウェア;hardware=ハードウェア;servidor=サーバー;base de datos=データベース;nube=クラウド;red=ネットワーク;internet=インターネット;pagina web=ウェブサイト;aplicacion=アプリ;inteligencia artificial=じんこうちのう;robot=ロボット;algoritmo=アルゴリズム;dato=データ;seguridad=セキュリティ;ciberseguridad=サイバーセキュリティ;contraseña=パスワード;usuario=ユーザー;cuenta=アカウント;archivo=ファイル;carpeta=フォルダ;copia de seguridad=バックアップ;error informatico=バグ;prueba=テスト;despliegue=デプロイ;version=バージョン;programador=プログラマー;ingeniero=エンジニア;diseñador=デザイナー;profesor=せんせい;estudiante=がくせい;abogado=べんごし;periodista=きしゃ;cocinero=コック;conductor=うんてんしゅ;policia=けいさつかん;bombero=しょうぼうし;agricultor=のうか;artista=げいじゅつか;musico=おんがくか;escritor=さっか;actor=はいゆう;cientifico=かがくしゃ;investigador=けんきゅうしゃ;traductor=ほんやくしゃ;teletrabajo=リモートワーク;entrevista=めんせつ;curriculum=りれきしょ`),
escuela: parse(`escuela primaria=しょうがっこう;instituto=こうこう;clase=じゅぎょう;aula=きょうしつ;profesor de japones=にほんごのせんせい;alumno=せいと;libro=ほん;cuaderno=ノート;lapiz=えんぴつ;boligrafo=ペン;papel=かみ;diccionario=じしょ;pregunta=しつもん;respuesta=こたえ;examen=しけん;nota=てんすう;deberes=しゅくだい;leccion=レッスン;palabra=ことば;frase=ぶん;gramatica=ぶんぽう;vocabulario=ごい;pronunciacion=はつおん;kanji=かんじ;hiragana=ひらがな;katakana=カタカナ;idioma=ことば;japones=にほんご;español=スペインご;ingles=えいご;catalan=カタルーニャご;frances=フランスご;aleman=ドイツご;chino=ちゅうごくご;coreano=かんこくご;matematicas=すうがく;historia=れきし;geografia=ちり;ciencia=かがく;biologia=せいぶつ;quimica=かがく;fisica=ぶつり;arte=びじゅつ;musica=おんがく;literatura=ぶんがく;filosofia=てつがく;psicologia=しんりがく;economia=けいざい;politica=せいじ;religion=しゅうきょう;cultura=ぶんか;tradicion=でんとう;fiesta=まつり;cumpleaños=たんじょうび;regalo=プレゼント;foto=しゃしん;video=どうが;pelicula=えいが;serie=ドラマ;anime=アニメ;manga=まんが;videojuego=ゲーム;novela=しょうせつ;poema=し;cancion=うた;concierto=コンサート;futbol=サッカー;baloncesto=バスケットボール;tenis=テニス;natacion=すいえい;esqui=スキー;senderismo=ハイキング;pesca=つり;fotografia=しゃしん;viaje=りょこう;lectura=どくしょ;escritura=さくぶん;dibujo=え;cocina hobby=りょうり;jardineria=ガーデニング`),
familia: parse(`familia=かぞく;madre=はは;padre=ちち;hijo=むすこ;hija=むすめ;hermano=きょうだい;hermana=しまい;abuelo=そふ;abuela=そぼ;nieto=まご;nieta=まご;marido=おっと;mujer=つま;esposa=つま;esposo=おっと;pareja=パートナー;novio=かれし;novia=かのじょ;amigo=ともだち;amiga=ともだち;vecino=となり;niño=こども;niña=おんなのこ;bebe=あかちゃん;adulto=おとな;persona=ひと;hombre=おとこ;mujer persona=おんな;gente=ひとびと;grupo=グループ;equipo=チーム;comunidad=コミュニティ;amor=あい;amistad=ゆうじょう;felicidad=しあわせ;tristeza=かなしみ;miedo=こわさ;enfado=いかり;sorpresa=おどろき;verguenza=はずかしさ;orgullo=ほこり;esperanza=きぼう;sueño deseo=ゆめ;recuerdo=おもいで;secreto=ひみつ;verdad=ほんとう;mentira=うそ;promesa=やくそく;ayuda=たすけ;gracias sustantivo=かんしゃ;perdon sustantivo=あやまり;broma=じょうだん;risa=わらい;lagrima=なみだ;sonrisa=えがお;beso=キス;abrazo=ハグ;matrimonio=けっこん;divorcio=りこん;nacimiento=たんじょう;muerte=し;vida=いのち`),
tiempo: parse(`hoy=きょう;mañana dia=あした;ayer=きのう;pasado mañana=あさって;anteayer=おととい;ahora=いま;antes=まえ;despues=あと;luego=あとで;pronto=もうすぐ;tarde hora=おそく;temprano=はやく;siempre=いつも;nunca=ぜんぜん;a veces=ときどき;a menudo=よく;raramente=めったに;semana=しゅう;mes=つき;año=とし;dia=ひ;noche=よる;mañana parte=あさ;tarde=ひる;atardecer=ゆうがた;madrugada=あけがた;fin de semana=しゅうまつ;lunes=げつようび;martes=かようび;miercoles=すいようび;jueves=もくようび;viernes=きんようび;sabado=どようび;domingo=にちようび;enero=いちがつ;febrero=にがつ;marzo=さんがつ;abril=しがつ;mayo=ごがつ;junio=ろくがつ;julio=しちがつ;agosto=はちがつ;septiembre=くがつ;octubre=じゅうがつ;noviembre=じゅういちがつ;diciembre=じゅうにがつ;primavera=はる;verano=なつ;otoño=あき;invierno=ふゆ;hora=じかん;minuto=ふん;segundo tiempo=びょう;momento=しゅんかん;futuro=しょうらい;pasado=かこ;presente=げんざい;historia pasada=れきし;edad=ねんれい;cumpleaños fecha=たんじょうび;calendario=カレンダー;agenda=スケジュール`),
adjetivos: parse(`grande=おおきい;pequeño=ちいさい;nuevo=あたらしい;viejo=ふるい;bueno=いい;malo=わるい;rapido=はやい;lento=おそい;caro=たかい;barato=やすい;alto=たかい;bajo=ひくい;largo=ながい;corto=みじかい;ancho=ひろい;estrecho=せまい;fuerte=つよい;debil=よわい;duro=かたい;blando=やわらかい;pesado=おもい;ligero=かるい;caliente=あつい;frio=さむい;tibio=あたたかい;fresco=すずしい;bonito=きれい;feo=みにくい;limpio=きれい;sucio=きたない;facil=やさしい;dificil=むずかしい;interesante=おもしろい;aburrido=つまらない;divertido=たのしい;feliz=うれしい;triste adjetivo=かなしい;ocupado=いそがしい;libre=ひま;famoso=ゆうめい;importante=たいせつ;necesario=ひつよう;posible=かのう;imposible=ふかのう;seguro=あんぜん;peligroso=きけん;saludable=けんこう;enfermo adjetivo=びょうき;joven=わかい;mayor edad=としうえ;inteligente=かしこい;amable=やさしい;simpatico=あかるい;serio=まじめ;tranquilo=しずか;ruidoso=うるさい;oscuro=くらい;brillante=あかるい;rojo=あかい;azul=あおい;blanco=しろい;negro=くろい;verde=みどり;amarillo=きいろ;rosa=ピンク;marron=ちゃいろ;gris=グレー;dorado=きんいろ;plateado=ぎんいろ;delicioso=おいしい;horrible sabor=まずい;comodo=べんり;incomodo=ふべん;util=やくにたつ;especial=とくべつ;normal=ふつう;extraño=へん;perfecto=かんぺき;increible=すごい;maravilloso=すばらしい;terrible=ひどい`),
lugares: parse(`japon=にほん;españa=スペイン;tokio=とうきょう;kioto=きょうと;osaka=おおさか;hokkaido=ほっかいどう;okinawa=おきなわ;madrid=マドリード;barcelona=バルセロナ;valencia=バレンシア;sevilla=セビリア;granada=グラナダ;bilbao=ビルバオ;francia=フランス;italia=イタリア;alemania=ドイツ;portugal=ポルトガル;inglaterra=イギリス;china=ちゅうごく;corea=かんこく;taiwan=たいわん;tailandia=タイ;vietnam=ベトナム;india=インド;australia=オーストラリア;canada=カナダ;mexico=メキシコ;brasil=ブラジル;argentina=アルゼンチン;chile=チリ;peru=ペルー;colombia=コロンビア;estados unidos=アメリカ;europa=ヨーロッパ;asia=アジア;africa=アフリカ;america=アメリカたいりく;oceania=オセアニア;antartida=なんきょく;monte fuji=ふじさん;hiroshima=ひろしま;nagoya=なごや;fukuoka=ふくおか;sapporo=さっぽろ;sendai=せんだい;kobe=こうべ;nara=なら;kamakura=かまくら;nikko=にっこう;hakone=はこね;atami=あたみ;yonago=よなご;tottori=とっとり;matsue=まつえ;izumo=いずも`),
};
export const WORD_INDEX = new Map();
for (const [cat, words] of Object.entries(LEXICON))
  for (const [es, kana] of Object.entries(words))
    if (!WORD_INDEX.has(es)) WORD_INDEX.set(es, { es, kana, cat });
export const REVERSE_INDEX = new Map([...WORD_INDEX.values()].map(w => [w.kana, w]));
const stripArt = s => s.replace(/^(el|la|los|las|un|una|unos|unas|mi|tu|su)\s+/, "").trim();
export function lookupWord(q) {
  const key = stripArt(String(q || "").trim());
  if (WORD_INDEX.has(key)) return WORD_INDEX.get(key);
  const words = key.split(" ");
  for (let n = words.length; n > 0; n--)
    for (let i = 0; i + n <= words.length; i++) {
      const k = words.slice(i, i + n).join(" ");
      if (WORD_INDEX.has(k)) return WORD_INDEX.get(k);
    }
  return null;
}

// es, dictionary, polite, past-polite, te-form
export const VERBS = `comer たべる たべます たべました たべて;beber のむ のみます のみました のんで;ir いく いきます いきました いって;venir くる きます きました きて;volver かえる かえります かえりました かえって;ver みる みます みました みて;oir きく ききます ききました きいて;escuchar きく ききます ききました きいて;hablar はなす はなします はなしました はなして;leer よむ よみます よみました よんで;escribir かく かきます かきました かいて;estudiar べんきょうする べんきょうします べんきょうしました べんきょうして;trabajar はたらく はたらきます はたらきました はたらいて;comprar かう かいます かいました かって;vender うる うります うりました うって;dormir ねる ねます ねました ねて;despertar おきる おきます おきました おきて;levantarse おきる おきます おきました おきて;correr はしる はしります はしりました はしって;caminar あるく あるきます あるきました あるいて;nadar およぐ およぎます およぎました およいで;viajar りょこうする りょこうします りょこうしました りょこうして;cocinar りょうりする りょうりします りょうりしました りょうりして;enseñar おしえる おしえます おしえました おしえて;aprender ならう ならいます ならいました ならって;entender わかる わかります わかりました わかって;pensar おもう おもいます おもいました おもって;creer しんじる しんじます しんじました しんじて;sentir かんじる かんじます かんじました かんじて;reir わらう わらいます わらいました わらって;llorar なく なきます なきました ないて;ayudar てつだう てつだいます てつだいました てつだって;esperar まつ まちます まちました まって;buscar さがす さがします さがしました さがして;encontrar みつける みつけます みつけました みつけて;perder なくす なくします なくしました なくして;usar つかう つかいます つかいました つかって;hacer する します しました して;crear つくる つくります つくりました つくって;jugar あそぶ あそびます あそびました あそんで;cantar うたう うたいます うたいました うたって;bailar おどる おどります おどりました おどって;conducir うんてんする うんてんします うんてんしました うんてんして;abrir あける あけます あけました あけて;cerrar しめる しめます しめました しめて;empezar はじめる はじめます はじめました はじめて;terminar おわる おわります おわりました おわって;descansar やすむ やすみます やすみました やすんで;vivir すむ すみます すみました すんで;conocer しる しります しりました しって;recordar おぼえる おぼえます おぼえました おぼえて;olvidar わすれる わすれます わすれました わすれて;preguntar きく ききます ききました きいて;responder こたえる こたえます こたえました こたえて;llamar でんわする でんわします でんわしました でんわして;enviar おくる おくります おくりました おくって;recibir もらう もらいます もらいました もらって;dar あげる あげます あげました あげて;prestar かす かします かしました かして;pagar はらう はらいます はらいました はらって;reservar よやくする よやくします よやくしました よやくして;entrar はいる はいります はいりました はいって;salir でる でます でました でて;subir のぼる のぼります のぼりました のぼって;bajar おりる おります おりました おりて;sentarse すわる すわります すわりました すわって;levantar たつ たちます たちました たって;morir しぬ しにます しにました しんで;nacer うまれる うまれます うまれました うまれて;crecer そだつ そだちます そだちました そだって;casarse けっこんする けっこんします けっこんしました けっこんして;programar プログラムする プログラムします プログラムしました プログラムして;pescar つる つります つりました つって;dibujar かく かきます かきました かいて;fotografiar とる とります とりました とって;limpiar そうじする そうじします そうじしました そうじして;lavar あらう あらいます あらいました あらって;ducharse シャワーをあびる シャワーをあびます シャワーをあびました シャワーをあびて`
.split(";").map(s => { const [es, dict, masu, past, te] = s.trim().split(" ");
  return { es, dict, masu, past, te, stem: masu.replace(/ます$/, ""),
    negative: masu.replace(/ます$/, "ません"), tai: masu.replace(/ます$/, "たいです") }; });
export const VERB_INDEX = new Map(VERBS.map(v => [v.es, v]));
const CAT_ALIAS = { comida:"comida", restaurante:"comida", casa:"casa", ropa:"casa",
  cuerpo:"cuerpo", salud:"cuerpo", naturaleza:"naturaleza", animales:"naturaleza",
  animal:"naturaleza", ciudad:"ciudad", transporte:"ciudad", viaje:"ciudad",
  trabajo:"trabajo", tecnologia:"trabajo", informatica:"trabajo", escuela:"escuela",
  aficiones:"escuela", cultura:"escuela", familia:"familia", sentimientos:"familia",
  tiempo:"tiempo", adjetivos:"adjetivos", colores:"adjetivos", lugares:"lugares",
  paises:"lugares", japon:"lugares" };
export const GRAMMAR = {
  "particulas":"は tema, が sujeto, を objeto, に destino/hora, へ dirección, で lugar/medio, と con, も también, から desde/porque, まで hasta, より que (comparación). Ej.: わたしは えきへ いきます.",
  "wa":"は marca el tema: わたしは がくせいです (yo soy estudiante). Se pronuncia «wa».",
  "ga":"が marca el sujeto o lo que gusta/poder: すしが すきです, にほんごが わかります.",
  "wo":"を marca el objeto directo: ほんを よみます (leo un libro). Se pronuncia «o».",
  "ni":"に marca destino, hora o existencia: えきに いきます, しちじに おきます, へやに ねこが います.",
  "de":"で marca lugar de acción o medio: かいしゃで はたらきます, でんしゃで いきます.",
  "pasado":"Pasado cortés: ます→ました (たべます→たべました). Pasado casual: たべた. Negativo pasado: たべませんでした.",
  "futuro":"No hay futuro separado: presente + tiempo. あした いきます = mañana iré. Intención: いくつもりです.",
  "negativo":"Cortés: ます→ません. Casual: たべない. Adjetivo い: たかくない. です→じゃありません.",
  "pregunta":"Añade か al final: いきますか. Palabras: なに qué, どこ dónde, いつ cuándo, だれ quién, なぜ por qué, どう cómo, いくら cuánto.",
  "quiero":"Querer hacer: raíz+たいです (たべたいです). Querer cosa: Xが ほしいです. Pedir: Xを ください.",
  "puedo":"Poder: diccionario+ことができます o potencial (たべられます). にほんごが はなせます.",
  "tengo que":"Obligación: なければなりません (いかなければなりません). Casual: いかなきゃ.",
  "condicional":"〜たら: あめが ふったら、いきません. 〜ば: やすければ かいます. 〜と: はるに なると さくらが さきます.",
  "comparativo":"Aは Bより 〜です: でんしゃは バスより はやいです. El más: いちばん 〜です.",
  "te":"Forma て conecta: たべて、ねます; pide: まってください; está haciendo: たべています; permiso: たべてもいいです.",
  "te imasu":"〜ています: acción en curso o estado: いま たべています, とうきょうに すんでいます.",
  "sugiru":"〜すぎます = demasiado: たかすぎます (demasiado caro), たべすぎました (comí demasiado).",
  "yasui":"Raíz+やすい = fácil de…: よみやすい. Raíz+にくい = difícil de…: よみにくい.",
  "contadores":"Personas 〜にん, cosas planas 〜まい, objetos 〜こ, libros 〜さつ, máquinas 〜だい, animales pequeños 〜ひき, veces 〜かい.",
  "keigo":"Lenguaje honorífico: いらっしゃる (estar/ir/venir), めしあがる (comer), ごらんになる (ver). Humilde: いただく, まいる, いたす.",
  "casual":"Casual (タメ口, con amigos/familia): だ en vez de です, diccionario, ね (¿eh?/acuerdo), よ (te lo digo), かな (me pregunto), contracciones 〜てる/〜ちゃう/〜なきゃ y omisión de は/が/を si el contexto aclara. Ej. cortés すしを食べました → casual すし食べた。",
  "keigo2":"Keigo real: sonkeigo eleva al otro (いらっしゃる, おっしゃる, ご覧になる), kenjōgo te rebaja (まいる, いたす, いただく), teineigo です/ます para todos. En tienda oirás いらっしゃいませ y かしこまりました.",
  "nativo":"Sonar nativo: omite 私は si se entiende, usa ね/よ al final, contrae 〜ている→〜てる, responde そうなんだ/なるほど/たしかに en vez de repetir la frase entera. Menos kanji seguidos, más kana en chat.",
  "casual2":"Casual: だ en vez de です, verbos en diccionario/pasado casual, partículas a veces omitidas: すし たべた？",
  "verbos":"Grupos: る (たべる), う (のむ/いく), irregulares する・くる. La forma ます sale de la raíz.",
  "adjetivos":"い: おおきい→おおきくない→おおきかった. な: しずかな まち, しずかです, しずかでした.",
  "adverbios":"とても muy, すこし un poco, よく a menudo/bien, ときどき a veces, ぜんぜん nunca (con negativo), たぶん quizá, きっと seguro.",
  "conjunciones":"そして y, でも pero, しかし sin embargo, だから por eso, から porque, ので porque (suave), けど aunque, または o.",
  "relativo":"La frase va antes del sustantivo: わたしが かいた ほん = el libro que escribí. Sin «que».",
  "koto":"Nominalizar: たべることが すきです (me gusta comer); 〜したことがあります = he hecho alguna vez.",
  "dar":"あげる dar (yo→otro), くれる darme, もらう recibir. La dirección importa muchísimo.",
  "pasivo":"Pasiva: たべられる (ser comido / poder comer según contexto). せんせいに ほめられました = fui elogiado por el profesor.",
  "causativo":"Causativo: たべさせる = hacer/dejar comer. 〜させてください = déjame hacerlo.",
  "orden":"Verbo al final, modificadores antes: わたしは きのう とうきょうで すしを たべました.",
  "numeros":"0 れい, 1 いち, 2 に, 3 さん, 4 よん, 5 ご, 6 ろく, 7 なな, 8 はち, 9 きゅう, 10 じゅう, 100 ひゃく, 1000 せん, 10000 いちまん.",
};
const ONES=["","いち","に","さん","よん","ご","ろく","なな","はち","きゅう"];
export function japaneseNumber(n){ n=+n; if(n===0)return"れい"; if(n>99999)return String(n);
  const part=(v,u,one)=>v?((v===1&&one)?"":ONES[v])+u:"";
  return part(Math.floor(n/10000),"まん",false)+part(Math.floor(n/1000)%10,"せん",true)
    +part(Math.floor(n/100)%10,"ひゃく",true)+part(Math.floor(n/10)%10,"じゅう",true)+ONES[n%10]; }
// Compositional phrase generator: every noun x frames + verbs x objects.
export function generatedPhrases(){
  const out=[]; const concrete=["comida","casa","escuela","trabajo","ciudad","naturaleza"];
  for(const w of WORD_INDEX.values()){
    if(["comida","casa","escuela","trabajo"].includes(w.cat)){
      out.push({es:`Quiero ${w.es}`,kana:`${w.kana}が ほしいです`,cat:w.cat});
      out.push({es:`¿Cuánto cuesta ${w.es}?`,kana:`${w.kana}は いくらですか`,cat:w.cat});
      out.push({es:`Necesito ${w.es}`,kana:`${w.kana}が ひつようです`,cat:w.cat});
    }
    if(!["tiempo","adjetivos","cuerpo"].includes(w.cat))
      out.push({es:`Me gusta ${w.es}`,kana:`${w.kana}が すきです`,cat:w.cat});
    if(concrete.includes(w.cat)||w.cat==="lugares")
      out.push({es:`¿Dónde está ${w.es}?`,kana:`${w.kana}は どこですか`,cat:w.cat});
    if(w.cat!=="adjetivos"&&w.cat!=="tiempo")
      out.push({es:`Esto es ${w.es}`,kana:`これは ${w.kana}です`,cat:w.cat});
    if(["casa","familia","naturaleza","escuela"].includes(w.cat)){
      const animate=["familia","naturaleza"].includes(w.cat);
      out.push({es:`Tengo ${w.es}`,kana:`${w.kana}が ${animate?"います":"あります"}`,cat:w.cat});
    }
  }
  for(const w of WORD_INDEX.values()){
    if(["comida","casa","escuela","trabajo"].includes(w.cat)){
      out.push({es:`Deme ${w.es}, por favor`,kana:`${w.kana}を ください`,cat:w.cat});
      out.push({es:`¿Tienen ${w.es}?`,kana:`${w.kana}は ありますか`,cat:w.cat});
      out.push({es:`Enséñeme ${w.es}`,kana:`${w.kana}を みせて ください`,cat:w.cat});
    }
    if(w.cat==="lugares"){
      out.push({es:`Quiero ir a ${w.es}`,kana:`${w.kana}に いきたいです`,cat:w.cat});
      out.push({es:`Soy de ${w.es}`,kana:`${w.kana}から きました`,cat:w.cat});
      out.push({es:`Vivo en ${w.es}`,kana:`${w.kana}に すんでいます`,cat:w.cat});
      out.push({es:`Casual: voy a ${w.es}`,kana:`${w.kana}に いく`,cat:w.cat});
    }
    if(w.cat==="comida"){
      out.push({es:`Quiero comer ${w.es}`,kana:`${w.kana}が たべたいです`,cat:w.cat});
      out.push({es:`Casual: ${w.es} está rico, ¿eh?`,kana:`${w.kana}、おいしいね`,cat:w.cat});
    }
  }
  const OBJ={comer:"comida",beber:"comida",cocinar:"comida",comprar:"comida",leer:"escuela",
    escribir:"escuela",estudiar:"escuela",aprender:"escuela",enseñar:"escuela",ver:"naturaleza",
    usar:"trabajo",buscar:"casa",crear:"trabajo",programar:"trabajo",dibujar:"escuela"};
  for(const [ves,cat] of Object.entries(OBJ)){const v=VERB_INDEX.get(ves);if(!v)continue;
    for(const o of [...WORD_INDEX.values()].filter(w=>w.cat===cat).slice(0,45)){
      out.push({es:`Quiero ${ves} ${o.es}`,kana:`${o.kana}を ${v.tai}`,cat:"verbos"});
      out.push({es:`Ayer: ${ves} ${o.es}`,kana:`きのう ${o.kana}を ${v.past}`,cat:"verbos"});
      out.push({es:`Casual: ${ves} ${o.es}`,kana:`${o.kana}${v.dict}`,cat:"verbos"});}}
  for(const v of VERBS){
    out.push({es:`Ayer: ${v.es} (pasado cortés)`,kana:`きのう ${v.past}`,cat:"verbos"});
    out.push({es:`Mañana: ${v.es}`,kana:`あした ${v.masu}`,cat:"verbos"});
    out.push({es:`No ${v.es} (cortés)`,kana:v.negative,cat:"verbos"});
    out.push({es:`Por favor, ${v.es}`,kana:`${v.te}ください`,cat:"verbos"});
    out.push({es:`En curso: ${v.es}`,kana:`${v.te}います`,cat:"verbos"});
    out.push({es:`Casual: ${v.es}`,kana:v.dict,cat:"verbos"});
  }
  return out;
}
export const GENERATED = generatedPhrases();
export const KNOWLEDGE_STATS = { words: WORD_INDEX.size, verbs: VERBS.length,
  grammar: Object.keys(GRAMMAR).length, phrases: GENERATED.length,
  categories: Object.keys(LEXICON).length };
const T=(ja,kana,es,extra={})=>({ja,kana,es,answered:true,...extra});
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
export function compose(q){
  let m;
  if((m=q.match(/^(?:quiero|necesito|busco|dame|ponme|traeme)\s+(.+)$/))){
    if(/^(una? )?(frase|palabra|ejemplo|tema|chiste)/.test(m[1])) return null;
    const v=m[1].match(/^([a-zñ]+)(?:\s+(.+))?$/);
    if(v&&VERB_INDEX.has(v[1])){const vb=VERB_INDEX.get(v[1]);
      // Direction verbs take に + place, never を: "quiero ir a Osaka
      // mañana" is 大阪に行きたいです, not 大阪を行きたいです.
      if(["ir","venir","volver","viajar"].includes(v[1])&&v[2]){
        const dest=v[2].replace(/^(a|al|a la|en|hacia)\s+/,"")
          .replace(/\s+(manana|hoy|ayer|esta noche|pasado manana)$/,"");
        const o=lookupWord(dest);
        if(o)return T(`${o.kana}に${vb.tai}`,`${o.kana}に ${vb.tai}`,
          `«Quiero ${v[1]} a ${o.es}» cortés: ${o.kana}に ${vb.tai}. に marca el destino.`);
      }
      const o=v[2]?lookupWord(v[2].replace(/\s+(manana|hoy|ayer|esta noche)$/,"")):null;
      return T(o?`${o.kana}を${vb.tai}`:vb.tai,o?`${o.kana}を ${vb.tai}`:vb.tai,
        `«Quiero ${v[1]}${o?" "+o.es:""}» cortés: ${o?o.kana+"を ":""}${vb.tai}. Casual, como entre amigos: ${o?o.kana:""}${vb.tai.replace("です","")}.`);}
    const w=lookupWord(m[1]); if(w) return T(`${w.kana}がほしいです`,`${w.kana}が ほしいです`,
      `«Quiero ${w.es}» = ${w.kana}が ほしいです. Para pedirlo: ${w.kana}を ください.`);
  }
  if((m=q.match(/^(?:me encanta|me encantan|adoro)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}が大好きです`,`${w.kana}が だいすきです`,`¡Te encanta ${w.es}! = ${w.kana}が だいすきです. ¿Por qué te gusta tanto?`);}
  if((m=q.match(/^(?:prefiero)\s+(.+?)\s+(?:al|a la|a|que)\s+(.+)$/))){const a=lookupWord(m[1]),b=lookupWord(m[2]);
    if(a&&b)return T(`${b.kana}より${a.kana}が好きです`,`${b.kana}より ${a.kana}が すきです`,
      `Prefieres ${a.es} a ${b.es}: ${b.kana}より ${a.kana}が すきです. より marca la comparación.`);}
  if((m=q.match(/^(?:donde esta|donde hay|donde puedo encontrar)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}はどこですか`,`${w.kana}は どこですか`,`«¿Dónde está ${w.es}?» = ${w.kana}は どこですか.`);}
  if((m=q.match(/^(?:cuanto cuesta|cuanto vale|precio de)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}はいくらですか`,`${w.kana}は いくらですか`,`«¿Cuánto cuesta ${w.es}?» = ${w.kana}は いくらですか.`);}
  if((m=q.match(/^(?:tengo|hay)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w){const animate=["familia","naturaleza"].includes(w.cat);
      return T(`${w.kana}が${animate?"います":"あります"}`,`${w.kana}が ${animate?"います":"あります"}`,
        `«Tengo/hay ${w.es}» = ${w.kana}が ${animate?"います (ser vivo)":"あります (cosa)"}. Cuéntame más.`);}}
  if((m=q.match(/^(?:voy a|ire a|quiero ir a|viajo a)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}に行きます`,`${w.kana}に いきます`,`«Voy a ${w.es}» = ${w.kana}に いきます. ¿Cuándo y con quién?`);}
  if((m=q.match(/^(?:estoy en|trabajo en|estudio en)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}にいます`,`${w.kana}に います`,`«Estoy en ${w.es}» = ${w.kana}に います. Si es acción allí: ${w.kana}で …します.`);}
  if((m=q.match(/^(?:me duele|me duelen)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}が痛いです`,`${w.kana}が いたいです`,`Te duele ${w.es}: ${w.kana}が いたいです. Cuídate; si sigue, びょういん (hospital).`);}
  if((m=q.match(/^(?:puedo|se|podria)\s+([a-zñ]+)(?:\s+(.+))?$/))&&VERB_INDEX.has(m[1])){
    const vb=VERB_INDEX.get(m[1]);const o=m[2]?lookupWord(m[2]):null;
    return T(`${vb.dict}ことができます`,`${vb.dict}ことが できます`,
      `«Puedo ${m[1]}${o?" "+o.es:""}» = ${o?o.kana+"を ":""}${vb.dict}ことが できます.`);}
  if((m=q.match(/^(?:ayer|anoche|la semana pasada)\s+(?:fui a|estuve en|visite)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`昨日${w.kana}に行きました`,`きのう ${w.kana}に いきました`,`Ayer fuiste a ${w.es}: きのう ${w.kana}に いきました. ¿Qué tal fue?`);}
  if((m=q.match(/^(?:mañana|manana|esta noche|el fin de semana)\s+(?:voy a|ire a)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`明日${w.kana}に行きます`,`あした ${w.kana}に いきます`,`Plan: ${w.kana}に いきます. ¿Con quién vas?`);}
  // noun + adjective / adjective + noun
  const parts=q.split(" ");
  if(parts.length===2){const a=lookupWord(parts[0]),b=lookupWord(parts[1]);
    if(a&&b&&a.cat!=="adjetivos"&&b.cat==="adjetivos")
      return T(`${b.kana}${a.kana}`,`${b.kana} ${a.kana}`,`«${a.es} ${b.es}» en japonés va al revés: ${b.kana} ${a.kana}.`);
    if(a&&b&&a.cat==="adjetivos"&&b.cat!=="adjetivos")
      return T(`${a.kana}${b.kana}`,`${a.kana} ${b.kana}`,`«${a.es} ${b.es}» = ${a.kana} ${b.kana}.`);}
  return null;
}

export const JOKES=["¿Por qué el sushi nunca llega tarde? Porque siempre va con wasabi… digo, con prisa. 🍣",
"Mi kanji favorito es 山: es una montaña que se ha peinado. ⛰️",
"¿Qué le dice un tren japonés a otro? «Perdona el retraso de tres segundos». 🚄",
"Estudié tanto hiragana que ahora sueño con subtítulos. 😴",
"El gato japonés no dice miau: dice にゃん y cobra en atún. 🐱",
"¿Por qué el ramen es buen amigo? Porque siempre te calienta. 🍜",
"Mi nivel de japonés: pido café como nativo, pago como turista. ☕",
"Si el monte Fuji tuviera wifi, se llamaría Fuji-net. 🗻",
"¿Qué hace una partícula perdida? Busca su tema: は, は, は. 😄",
"El tofu es tan tranquilo que medita en la sopa de miso. 🍲"];
export const FACTS=["Japón tiene más de 14.000 islas; las cuatro grandes son Honshu, Hokkaido, Kyushu y Shikoku.",
"El shinkansen lleva funcionando desde 1964 y es famoso por su puntualidad.",
"En Japón hay máquinas expendedoras de casi todo: bebidas, helados, paraguas y hasta huevos.",
"El monte Fuji mide 3.776 metros y es un volcán sagrado.",
"Los cerezos florecen pocas semanas: por eso el hanami se celebra tanto.",
"Japón tiene tres escrituras mezcladas: hiragana, katakana y kanji.",
"Hay más mascotas que niños pequeños en Japón, según estimaciones recientes.",
"El konbini japonés vende comida caliente, paga facturas y hasta imprime documentos.",
"Onsen: bañarse desnudo, lavarse antes y nada de bañador. Regla de oro.",
"En Tokio, la estación de Shinjuku mueve millones de personas al día."];
export const QUESTIONS=["¿Qué harías si vivieras un año en Japón?","¿Cuál es tu recuerdo favorito de viaje?",
"¿Qué comida podrías comer cada día?","¿Qué aprendiste esta semana?","¿Prefieres mar o montaña? ¿Por qué?",
"¿Qué harías con un día libre perfecto?","¿Qué película te hizo llorar o reír mucho?",
"¿Qué quieres mejorar este año?","¿Con qué persona famosa cenarías?","¿Qué lugar de España enseñarías a un japonés?",
"¿Qué es lo más difícil de tu trabajo?","¿Qué canción no te cansas de oír?"];
const OPINIONS=[
[/inteligencia artificial|chatgpt|\bia\b|robots?/,"人工知能は便利です","じんこうちのうは べんりです","La IA es útil si la usamos con cabeza: automatiza lo repetitivo, pero el criterio sigue siendo humano. 人工知能 (jinkō chinō). ¿Tú la usas en el trabajo?"],
[/programacion|programar|java|python|javascript|codigo|software/,"プログラミングは楽しいです","プログラミングは たのしいです","Programar es resolver puzles que pagan facturas. En japonés: プログラミング. ¿Qué lenguaje te gusta más?"],
[/ciberseguridad|hacker|seguridad informatica/,"セキュリティは大切です","セキュリティは たいせつです","La ciberseguridad es como cerrar la puerta: aburrido hasta que falta. セキュリティ = seguridad. ¿Te interesa ese mundo?"],
[/futbol|barca|barcelona cf|madrid|liga|champions/,"サッカーが好きです","サッカーが すきです","El fútbol mueve pasiones. サッカー (sakkā). ¿Ves los partidos en casa o en el estadio?"],
[/cine|pelicula|serie|netflix/,"映画が好きです","えいがが すきです","Una buena película se queda contigo días. 映画 (eiga). ¿Cuál recomiendas últimamente?"],
[/musica|cancion|concierto|guitarra|piano/,"音楽は素晴らしいです","おんがくは すばらしいです","La música cambia el día en tres minutos. 音楽 (ongaku). ¿Qué escuchas cuando trabajas?"],
[/libro|novela|leer|lectura/,"読書が好きです","どくしょが すきです","Leer es viajar sin maleta. 読書 (dokusho). ¿Qué estás leyendo ahora?"],
[/videojuego|nintendo|playstation|xbox|switch/,"ゲームは楽しいです","ゲームは たのしいです","Los videojuegos ya son cultura. ゲーム (gēmu). ¿A qué juegas con la familia?"],
[/espacio|universo|planeta|estrella|luna|marte|agujero/,"宇宙は広いです","うちゅうは ひろいです","El universo es enorme y nosotros, curiosos. 宇宙 (uchū). ¿Te gustaría ver la Tierra desde fuera?"],
[/dinosaurio|fosil/,"恐竜はすごいです","きょうりゅうは すごいです","Los dinosaurios dominaron 160 millones de años; nosotros llevamos un rato. 恐竜 (kyōryū). ¿Cuál es tu favorito?"],
[/historia|guerra|imperio|romano|medieval/,"歴史は面白いです","れきしは おもしろいです","La historia explica el presente, si la escuchamos. 歴史 (rekishi). ¿Qué época te fascina?"],
[/dinero|inversion|bolsa|acciones|ahorro|hipoteca/,"お金は大切です","おかねは たいせつです","El dinero es una herramienta, no el objetivo. お金 (okane). ¿Ahorras para algo concreto?"],
[/ejercicio|gimnasio|correr|salud|dieta|peso/,"健康は大切です","けんこうは たいせつです","Moverse cada día vale más que un atracón semanal. 健康 (kenkō) = salud. ¿Qué ejercicio te gusta?"],
[/dormir|sueño|insomnio|descanso/,"睡眠は大切です","すいみんは たいせつです","Dormir bien es el superpoder barato. 睡眠 (suimin). ¿Cuántas horas duermes?"],
[/niños|hijos|escuela infantil|crianza/,"子供は元気です","こどもは げんきです","Los niños aprenden jugando, también idiomas. 子供 (kodomo). ¿Qué les gusta hacer?"],
[/teletrabajo|remoto|oficina|jefe|trabajo/,"仕事は大変です","しごとは たいへんです","Trabajar bien y vivir bien: el equilibrio difícil. 仕事 (shigoto). ¿Prefieres casa u oficina?"],
[/clima|cambio climatico|calentamiento|medio ambiente/,"環境を守りましょう","かんきょうを まもりましょう","Cuidar el entorno es cuidarnos. 環境 (kankyō). ¿Qué haces tú en casa?"],
[/animales|perro|gato|mascota/,"動物が好きです","どうぶつが すきです","Los animales nos enseñan paciencia. 動物 (dōbutsu). ¿Tienes mascota?"],
[/comida española|paella|tortilla|jamon/,"スペイン料理はおいしいです","スペインりょうりは おいしいです","La cocina española es seria competencia para la japonesa. 料理 (ryōri). ¿Qué plato defiendes a muerte?"],
[/viajar|viaje|vacaciones|vuelo|hotel/,"旅行が好きです","りょこうが すきです","Viajar abre la cabeza. 旅行 (ryokō). ¿Próximo destino soñado?"],
[/idiomas|lenguas|aprender japones|estudiar/,"言語は面白いです","げんごは おもしろいです","Cada idioma es otra forma de ver el mundo. 言語 (gengo). ¿Qué te cuesta más del japonés?"],
[/familia|padres|madre|padre|hermanos/,"家族は大切です","かぞくは たいせつです","La familia es el equipo original. 家族 (kazoku). ¿Sois de reuniros mucho?"],
[/amor|pareja|matrimonio|boda/,"愛は大切です","あいは たいせつです","El amor se demuestra en lo pequeño, cada día. 愛 (ai). ¿Eres romántico o práctico?"],
[/amistad|amigos/,"友達は大切です","ともだちは たいせつです","Un buen amigo es familia elegida. 友達 (tomodachi). ¿Mantienes amigos de la infancia?"],
[/futuro|dentro de diez|en diez años/,"将来が楽しみです","しょうらいが たのしみです","El futuro se construye hoy, poco a poco. 将来 (shōrai). ¿Cómo te ves en diez años?"],
[/coche|conducir|trafico/,"車は便利です","くるまは べんりです","El coche da libertad y quita aparcamiento. 車 (kuruma). ¿Conduces a diario?"],
[/tren|shinkansen|metro/,"電車は速いです","でんしゃは はやいです","El tren japonés es otro nivel de puntualidad. 電車 (densha). ¿Usas tren a menudo?"],
[/mar|playa|oceano|nadar/,"海が好きです","うみが すきです","El mar ordena la cabeza. 海 (umi). ¿Playa tranquila o con olas?"],
[/montaña|senderismo|esqui|nieve/,"山が好きです","やまが すきです","La montaña pone las cosas en su sitio. 山 (yama). ¿Subes a menudo?"],
[/verano|invierno|primavera|otoño/,"季節が変わります","きせつが かわります","Cada estación tiene su comida en Japón. 季節 (kisetsu). ¿Tu estación favorita?"],
[/politica|gobierno|elecciones/,"政治は難しいです","せいじは むずかしいです","La política afecta a todo, aunque canse. 政治 (seiji). Mejor: ¿qué cambiarías tú primero?"],
[/religion|dios|iglesia|templo/,"お寺が好きです","おてらが すきです","En Japón conviven sintoísmo y budismo con naturalidad. お寺 (otera) = templo. ¿Te gustan los templos?"],
[/muerte|morir|envejecer/,"人生は短いです","じんせいは みじかいです","La vida es corta: por eso importa cómo la llenamos. 人生 (jinsei). ¿Qué quieres hacer sí o sí?"],
[/cafe|cerveza|vino/,"コーヒーが好きです","コーヒーが すきです","Un buen café arregla mañanas. コーヒー (kōhī). ¿Cómo lo tomas?"],
[/anime|manga|otaku/,"アニメが好きです","アニメが すきです","El anime es una puerta enorme al japonés. アニメ. ¿Cuál viste primero?"],
];

// Teach-me intent: a real rotating mini-lesson, never the generic fallback.
// Regression: "explícame algo" used to fall through (no grammar key named
// "algo") to the single なるほど、面白いですね reply, every time.
export const TEACH_LESSONS=[
["はとがの違い","はと がの ちがい","Mini-lección: は marca el tema y が el sujeto o lo que gusta. わたしは アルベルトです (yo soy Alberto), pero すしが すきです (me gusta el sushi, con が). Prueba: di «me gusta el ramen» con が."],
["過去形です","かこけいです","Mini-lección, pasado cortés: ます pasa a ました. たべます (como) → たべました (comí); いきます → いきました (fui). Casual sería たべた. Prueba: «ayer comí sushi» = きのう すしを たべました."],
["ねとよ","ねと よ","Mini-lección, sonar nativo: ね busca acuerdo («¿eh?») y よ informa. おいしいね = está rico, ¿eh?; あした あめだよ = mañana llueve, te aviso. Prueba una frase terminada en ね."],
["助数詞です","じょすうしです","Mini-lección, contadores: personas 〜にん, cosas 〜こ, libros 〜さつ, máquinas 〜だい, bebidas 〜はい. ほんが さんさつ = tres libros. Prueba: ¿cómo dirías «dos personas»? ふたり (excepción famosa)."],
["丁寧とカジュアル","ていねいと カジュアル","Mini-lección, registros: cortés すしを たべました; casual con amigos すし たべた, sin を ni です. El casual omite lo que el contexto ya dice. Prueba a decir «voy a casa» casual: いえに かえる."],
["て形です","てけいです","Mini-lección, forma て: conecta y pide. たべて、ねます (como y duermo); まってください (espera, por favor); たべています (estoy comiendo). Prueba: «estoy estudiando» = べんきょうしています."],
["語順です","ごじゅんです","Mini-lección, orden: el verbo va al final. わたしは きのう とうきょうで すしを たべました = yo ayer en Tokio sushi comí. Quién-cuándo-dónde-qué-verbo. Prueba a montar «mañana voy a Osaka»."],
["あげる、くれる、もらう","あげる、くれる、もらう","Mini-lección, dar y recibir: あげる doy a otro, くれる me dan a mí, もらう recibo. La dirección manda. ともだちが ほんを くれました = mi amigo me dio un libro."],
["たいとほしい","たいと ほしい","Mini-lección, querer: acción con 〜たいです (たべたいです, quiero comer) y cosa con が ほしいです (くるまが ほしいです, quiero un coche). Prueba: «quiero ir a Japón» = にほんに いきたいです."],
["できます","できます","Mini-lección, poder: diccionario + ことが できます. およぐことが できます = puedo nadar; にほんごが はなせます = puedo hablar japonés (potencial, con が). Prueba una cosa que sabes hacer."],
["形容詞です","けいようしです","Mini-lección, adjetivos: い cambia (おおきい→おおきくない→おおきかった) y な acompaña (しずかな まち, ciudad tranquila). Prueba: «no es caro» = たかくないです."],
["数字です","すうじです","Mini-lección, números: 1 いち, 2 に, 3 さん, 4 よん, 5 ご, 6 ろく, 7 なな, 8 はち, 9 きゅう, 10 じゅう, 100 ひゃく, 1000 せん, 10000 いちまん. Di un número y te lo digo en japonés."],
["発音です","はつおんです","Mini-lección, pronunciación: は se lee «wa» como partícula, へ se lee «e» y を se lee «o». こんにちは suena konnichiwa. Repite: わたしは がくせいです."],
["省略です","しょうりゃくです","Mini-lección, omisión nativa: si se entiende, fuera 私は. ¿Comiste? たべた？ — たべた。Respuestas cortas: そうなんだ (ah, ya), たしかに (cierto), なるほど (ya veo). Prueba a responder solo そうなんだ."],
["敬語です","けいごです","Mini-lección, keigo: en tienda oirás いらっしゃいませ (bienvenido) y かしこまりました (entendido, señor). Tú basta con です/ます y すみません. Prueba a pedir algo con 〜を ください."],
["比較です","ひかくです","Mini-lección, comparar: Aは Bより 〜です. でんしゃは バスより はやいです = el tren es más rápido que el bus. El más: いちばん. Prueba a comparar dos comidas."],
];
export function teachLesson(state={}){
  state.teachIdx=((state.teachIdx||0)%TEACH_LESSONS.length);
  const [ja,kana,es]=TEACH_LESSONS[state.teachIdx++];
  return T(ja,kana,es+" Di «explícame algo» otra vez y sigo con otra lección distinta.");
}
export function matchKnowledge({raw,q,state,tutor}){
  let m; const idx=(state.knowIdx=(state.knowIdx||0)+1);
  // Teach/explain intent FIRST (before grammar-key lookup): "algo" is not a
  // grammar topic, it is a request for any lesson.
  if(/^(explicame|ensename|ensenadme|dime|cuentame|hablame|quiero aprender|quiero que me expliques|quiero que me ensenes|leccion|clase|tema nuevo|algo nuevo|sorprendeme)( algo( nuevo| nueva)?| una cosa| cosas| japones| de japones| nuevo| nueva| de algo)?$/.test(q))
    return teachLesson(state);
  if((m=q.match(/^(?:explicame|ensename|quiero aprender)\s+(?:el |la |los |las |un |una |sobre )?(.+)$/))){
    const topic=m[1].trim();
    if(/^(algo|japones|gramatica|una cosa|cosas)$/.test(topic)) return teachLesson(state);
    const gk=Object.keys(GRAMMAR).sort((a,b)=>b.length-a.length).find(k=>topic.includes(k));
    if(gk) return T("文法です","ぶんぽうです",`Gramática (${gk}): ${GRAMMAR[gk]}`);
    const w=lookupWord(topic);
    if(w) return T(w.kana,w.kana,`«${cap(w.es)}» = ${w.kana} (${w.cat}). Ejemplos: ${w.kana}が すきです (me gusta ${w.es}) · ${w.kana}は どこですか (¿dónde está ${w.es}?) · ${w.kana}を ください (deme ${w.es}).`);
    // Unknown named topic: teach something real and say so, never generic.
    const l=teachLesson(state);
    return T(l.ja,l.kana,`De «${topic}» no tengo lección propia todavía, así que te enseño esto: ${l.es}`);
  }
  if(/chiste|hazme reir|cuentame algo gracioso/.test(q))
    return T("冗談です","じょうだんです",JOKES[idx%JOKES.length]+" ¿Te sabes uno tú?");
  if(/dato curioso|curiosidad|cuentame algo|sorprendeme/.test(q))
    return T("面白い話です","おもしろい はなしです",FACTS[idx%FACTS.length]);
  if(/preguntame|hazme una pregunta|entrevistame/.test(q))
    return T("質問です","しつもんです",QUESTIONS[idx%QUESTIONS.length],{pending:"free_answer"});
  if(/quiz|examiname|ponme a prueba/.test(q)){const w=[...WORD_INDEX.values()][(idx*37)%WORD_INDEX.size];
    state.quiz=w; return T("クイズです","クイズです",`Quiz: ¿cómo se dice «${w.es}» en japonés?`,{pending:"quiz"});}
  if(state.pending==="quiz"&&state.quiz){const w=state.quiz;state.quiz=null;state.pending=null;
    const ok=q.includes(w.kana)||(raw||"").includes(w.kana);
    return T(ok?"正解です":"残念です",ok?"せいかいです":"ざんねんです",
      ok?`¡Correcto! ${w.es} = ${w.kana}. +10 XP.`:`Casi: «${w.es}» es ${w.kana}. Repítelo y seguimos.`,{xp:ok?10:2});}
  if((m=q.match(/(?:vocabulario|palabras|frases)(?: de| sobre)? ([a-zñ ]+)$/))){
    const cat=CAT_ALIAS[m[1].trim()]||CAT_ALIAS[m[1].trim().split(" ")[0]];
    if(cat){state.lastCat=cat;const list=Object.entries(LEXICON[cat]).slice((idx*5)%20,(idx*5)%20+12);
      return T(`${cat}の言葉です`,"ことばです",`Vocabulario de ${cat} (${Object.keys(LEXICON[cat]).length} palabras en mi lista): `+
        list.map(([es,k])=>`${es}=${k}`).join(" · ")+". Pide «más» para seguir.");}}
  if(/^(mas|mas palabras|otras|otra tanda)$/.test(q)&&state.lastCat){
    const cat=state.lastCat,all=Object.entries(LEXICON[cat]);
    const list=all.slice((idx*12)%all.length,(idx*12)%all.length+12);
    return T("どうぞ","どうぞ",list.map(([es,k])=>`${es}=${k}`).join(" · ")+".");}
  if((m=q.match(/(?:gramatica|explicame|como funciona|regla de|que es la particula|particula)\s*([a-zñ0-9 ]*)$/))){
    const key=Object.keys(GRAMMAR).sort((a,b)=>b.length-a.length).find(k=>m[1].includes(k))||(q.includes("particula")?"particulas":null);
    if(key)return T("文法です","ぶんぽうです",`Gramática (${key}): ${GRAMMAR[key]}`);}
  if(/gramatica|temas de gramatica/.test(q))
    return T("文法です","ぶんぽうです","Puedo explicar: "+Object.keys(GRAMMAR).join(", ")+". Di «explícame el pasado», por ejemplo.");
  if((m=q.match(/(?:conjuga|conjugacion de|formas de|verbo)\s+([a-zñ]+)/))&&VERB_INDEX.has(m[1])){
    const v=VERB_INDEX.get(m[1]);
    return T(v.dict,v.dict,`«${m[1]}»: diccionario ${v.dict} · cortés ${v.masu} · pasado ${v.past} · negativo ${v.negative} · forma て ${v.te} · quiero ${v.tai}.`);}
  if((m=q.match(/como se dice (?:el numero )?(\d{1,5})(?: en japones)?$/)))
    return T(japaneseNumber(m[1]),japaneseNumber(m[1]),`${m[1]} en japonés: ${japaneseNumber(m[1])}.`);
  if((m=q.match(/(?:que es|define|significado de)\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(w.kana,w.kana,`«${cap(w.es)}» = ${w.kana} (categoría: ${w.cat}). Ejemplo: ${w.kana}が すきです = me gusta ${w.es}.`);}
  if((m=q.match(/(?:ejemplo|frase)(?: con| de)?\s+(.+)$/))){const w=lookupWord(m[1]);
    if(w)return T(`${w.kana}が好きです`,`${w.kana}が すきです`,
      `Ejemplos con ${w.es} (${w.kana}): ${w.kana}が すきです (me gusta) · ${w.kana}は どこですか (¿dónde está?) · ${w.kana}を ください (deme ${w.es}).`);}
  const composed=compose(q); if(composed)return composed;
  for(const [re,ja,kana,es] of OPINIONS) if(re.test(q)) return T(ja,kana,`Sobre «${raw}»: ${es}`);
  if(/^(creo que|pienso que|en mi opinion|para mi)\b/.test(q))
    return T("なるほど","なるほど",`Interesante opinión: «${raw}». En japonés: 〜と おもいます (…to omoimasu = creo que…). ¿Por qué lo piensas?`);
  if(/^(porque|por que)\b/.test(q)&&q.length>12)
    return T("そうですか","そうですか","Entendido, tiene lógica. «Porque» = から (kara) al final de la razón. ¿Y qué pasó después?");
  if(/^(ayer|anoche|el otro dia|la semana pasada|el año pasado)\b/.test(q))
    return T("昨日のことですね","きのうの ことですね",`Me cuentas algo pasado: «${raw}». Marca de pasado cortés: 〜ました. ¿Fue un buen día?`);
  if(/^(mañana|manana|esta noche|el fin de semana|la semana que viene|el año que viene)\b/.test(q))
    return T("楽しみですね","たのしみですね",`Plan futuro: «${raw}». En japonés basta el tiempo + presente: あした …ます. ¿Te apetece?`);
  if(/^(cuando era|de pequeño|de pequeña|en mi infancia)\b/.test(q))
    return T("子供のとき","こどもの とき",`Qué bonito recuerdo: «${raw}». 子供のとき (kodomo no toki) = cuando era niño/a. Cuéntame otro.`);
  if(/^(si pudiera|si tuviera|ojala)\b/.test(q))
    return T("夢ですね","ゆめですね",`Ese deseo: «${raw}». 〜たらいいな (…tara ii na = ojalá…). ¿Qué harías primero?`);
  if(/^(prefiero|mejor|peor|mas que|menos que)\b/.test(q))
    return T("なるほど","なるほど",`Comparando: «${raw}». Aは Bより …です. ¿Y por qué esa elección?`);
  if(/^(que|como|donde|cuando|quien|cuanto|cual)\b/.test(q)) return null; // factual: admitted upstream
  return null; // coach owns the rotating fallback
}
