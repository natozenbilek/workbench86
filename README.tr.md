# workbench86

English: [README.md](README.md)

workbench86, DIGIAC 2000 laboratuvar eğitim setinin tarayıcıdaki tezgâhı. 8086 real mode assembly kodunu burada yazar, programı debugger'ı geriye doğru da adım atabilen bir simülatörde çalıştırır, eğitim setinin I/O portlarının nasıl tepki verdiğini izler, assemble edilmiş byte'ları da WebSerial üzerinden fiziksel karta yüklersiniz.

Canlı demo: <https://natozenbilek.github.io/workbench86/>. Adım adım anlatım: <https://natozenbilek.github.io/workbench86/howto/?lang=tr>.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png">
  <img src="docs/screenshots/overview.png" alt="workbench86'nın ana penceresi, açık tema. Soldaki Explorer'da demos klasörü açık, fibonacci.asm seçili. Ortadaki editörde, 52 adımdan sonra sırada bekleyen komut olan 14. satır (NXTFIB) işaretli. Sağdaki debug panelinde az önce dallanan LOOP komutu ve 3'ten 2'ye inen CX var, altında da general purpose, segment ve control register'lar görünüyor.">
</picture>

workbench86 ilk açıldığında koyu temadadır. Üst çubuktaki ⋮ menüsünün Theme maddesinde o anki temanın adı yazar (Dark ya da Light); basınca öbür temaya geçilir ve seçim hatırlanır. GitHub da kendi temanıza uyan ekran görüntüsünü gösterir.

Bu README v5 sürümünü anlatıyor. Değişiklikler [CHANGELOG.md](CHANGELOG.md) dosyasında, açık sorunlar da [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) dosyasında listeleniyor.

Editörün üstündeki bir not v5'in yeni olduğunu söyler ve önceki sürüme, v4.1'in bu sayfanın yanındaki tarihli kopyasına bağlantı verir. O kopya aynı dosyaları açar. Notun × düğmesi onu o tarayıcıda bir sonraki sürüme kadar kapatır.

## Neden var

Hedef donanım, LJ Technical Systems'in DIGIAC 2000 Microprocessor Training System eğitim seti, daha doğrusu setin 80286 CPU kartı. Laboratuvarda bu karta "PAT" deniyor; bu, üreticinin verdiği bir ürün adı değil, Hacettepe Üniversitesi'nde kullanılan yerel bir ad. Kart, Hacettepe Üniversitesi Bilgisayar Mühendisliği'nde BBM436 Mikroişlemciler Laboratuvarı dersinde ve İstanbul Teknik Üniversitesi'nde kullanılıyor.

Set modüler. Kasada CPU kartı ile keypad ve display modülü durur; çevre birimleri (peripheral) ise Applications Module'dedir: LED'ler, optik disk encoder'ı olan bir DC motor, bir potansiyometre, ADC ve DAC, ultrasonik verici ve alıcı, optik bağlantı (optical link) ve bir piezo buzzer.

Bu karta program, kartla birlikte gelen komut satırı assembler'ı Merlin ile yazılır. Programı yazar, assemble eder ve byte'ları kartın ROM monitörü aracılığıyla belleğe yerleştirirsiniz; `PATCALLS.INC` ve INT 28H çağrı kümesi de bu monitörden gelir. Merlin'in vermediği şey, makinenin içini görmek: program çalışırken register ya da bellek göstergesi yok, bir şeyi kaçırdığınızda bir komut geri gitmenin yolu yok ve önünüzde fiziksel bir kart yokken hiçbir şeyi deneyemezsiniz. Pratikte bu, lab saatini beklemek demek.

workbench86 bu iş akışını değiştirmiyor, etrafına tam bir IDE kuruyor. Ne kartın ne de Merlin'in kurallarının yerini alıyor: `INCLUDE PATCALLS.INC` ile yazılmış bir program burada da olduğu gibi assemble olur, yani mevcut ders materyali değişmeden kullanılabilir. Simülatörün çalıştırdığı byte dizisi, yüklemenin karta gönderdiğiyle aynıdır; bu yüzden program, donanıma gitmeden önce simülatörde doğru hale getirilir.

workbench86 tek sayfalık bir uygulama. Build adımı, backend, kütüphane ya da framework yok. 59 dosyada yaklaşık 15,3 kLOC JavaScript ve 7 dosyada 2,2 kLOC CSS var (boş olmayan satırlar), hepsi vanilla; yazı tiplerinin tanımları ayrıca `fonts/fonts.css`'te. How to use sayfası bunlara bir script ve bir stil dosyası (ikisi birlikte yaklaşık 0,7 kLOC), test düzeneği de 15 script ve `run.sh` (4,7 kLOC) ekliyor. Herhangi bir statik sunucudan çalışır; büyük kısmı `file://` üzerinden de çalışır. Sayfa başka bir sunucuya istek göndermez: iki web fontu, Atkinson Hyperlegible Next ve JetBrains Mono, `fonts/` klasöründe; How to use sayfası da aynı klasörü kullanıyor.

## Hızlı başlangıç

Depoyu klonlayıp `index.html` dosyasını açın:

```bash
git clone https://github.com/natozenbilek/workbench86.git
cd workbench86
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

Editör, assembler, simülatör ve debugger bu şekilde çalışır. Çalışmayan iki şey var. Örnek programlar `fetch` ile yüklenir ve tarayıcı bunu `file://` üzerinden engeller, bu yüzden Explorer'daki dört örnek klasörü boş kalır; `languages` altındaki yerleşik örnekler yine de açılır. WebSerial ise secure context ister. İkisi için de dizini HTTP üzerinden sunun:

```bash
python3 -m http.server 8000
```

Sonra <http://localhost:8000> adresini açın.

İlk programınız:

1. Explorer'da `demos` klasörünü açıp `fibonacci.asm` dosyasına tıklayın. Örnek açılınca assemble edilip simülatöre yüklenir. Değişiklik yaptıktan sonra `Ctrl+Enter` ile yeniden assemble edersiniz.
2. `Step` düğmesine birkaç kez basın. Debug panelinin en üstündeki Current instruction kartı, mnemonic'i, komutun ne yaptığını ve değişen register'ları gösterir.
3. Bir adımı geri almak için `← Back`, yeniden yapmak için `Fwd →` düğmesine basın. Register'lar, bellek, portlar ve çevre birimlerinin durumu birlikte geri sarılır.
4. Serbest çalıştırmak için `Run` (varsayılan 20 Hz), durdurmak için `Pause` düğmesine basın. Bir Run geçmişe tek adım olarak girer; bu yüzden Run'dan sonra `← Back`, Run'ın başladığı yere döner.

## How to use sayfası

![How to use sayfasının ilk kartı. Sayfanın üst çubuğunda workbench86'ya dönüş bağlantısı, 1 / 57 kart sayacı, README ve Hardware guide bağlantıları, Present düğmesi, TR ile EN arasında dil seçimi ve tema düğmesi var. Kartta başlık, 'An 8086 simulator in the browser, with upload to the DIGIAC 2000 board' satırı, sürüm numarası ve uygulamanın bir ekran görüntüsü duruyor.](docs/screenshots/howto.png)

Adım adım bir anlatım [howto/](https://natozenbilek.github.io/workbench86/howto/) sayfasında; uygulamada üst çubuktaki ⋮ menüsünün ilk maddesi olan How to use bu sayfayı açar. Sayfada hem Türkçesi hem İngilizcesi olan 57 kart var: seri iletişimin temelleri (RS-232, TX ve RX, 9600 8N2), simülatörde çalışma, karta yükleme (PAT RESET, yeni bir `PAT:`, 0080 segmentiyle `C` ve `G`), kart modu ve hata kodları.

Sayfa İngilizce açılır; adrese `?lang=tr` ya da `?lang=en` eklenirse o dil açılır. TR | EN düğmesindeki seçim de hatırlanır. Sayfa uygulamanın temasıyla açılır. Kartlar arasında ok tuşları, Space, Page Up, Page Down, Home ve End ile gezilir; Present (ya da `F`) kartları tam ekranda tek tek gösterir, `Esc` ile çıkılır. Konuşmacı notları yalnızca Türkçedir ve adreste `?notes` varsa görünür. Ekran görüntülerinde kartın verdiği cevaplar PAT monitörünün bir modelinden alındı; gerçek bir kartta biraz farklı görünebilir.

## Özellikler

### Explorer ve dosyalar

Explorer'ın üstünde New, Open ve Download düğmeleri var. Klasörler sırasıyla My files, assignments, demos, hardware, scripts ve languages. `languages` klasöründe sekiz yerleşik örnek var: `c/led_blink.c`, `python/counter.py`, `go/chase.go`, `java/blink.java`, `cpp/counter.cpp` ve `asm/` altında `led_blink.asm`, `knight_rider.asm` ile `fibonacci.asm`. Translate to ASM ilk dosyayı yazdığında `generated` adında bir klasör belirir.

New bir isim sorar ve dosyayı My files içinde oluşturur: uzantı yazılmazsa `.asm` dosyası olur ve `ORG 0100H` ile `INCLUDE PATCALLS.INC` satırlarıyla başlar; başka uzantılı bir dosya boş başlar. Open, bilgisayarınızdan 1 MB'a kadar `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyalarını alıp My files'a koyar. Bir örnek programla ya da `languages` örneğiyle aynı adı taşıyan dosya (`Fibonacci`, `fibonacci.asm`), örneğin kopyası gibi, sonuna `-2` eklenerek girer; örnek kendi adını korur. Bir programın byte'larını, yani bir `.hex` ya da `.bin` dosyasını da alır ve Import gibi belleğe yükler (bkz. [Dışa ve içe aktarma](#dışa-ve-içe-aktarma)); bunlar My files'a girmez, My files'ta bir klasörün Open file here… komutu da onları almaz. Download, `Ctrl+S` ya da `Cmd+S` açık dosyayı kendi adıyla kaydeder; Windows'ta satır sonları CRLF olur.

Örnek programlar ve `languages` örnekleri yeniden adlandırılamaz, silinemez, değişmez de. Birinde ilk değişikliği yaptığınızda o sekme My files'ta bir kopyaya dönüşür. Kopya örnek dosyanın adını alır, durum çubuğu da bu adı yazar: PA01'i düzenlerseniz `pa01-subtract-byte.asm` olur. O adda bir dosya zaten varsa sonuna `-2`, `-3` eklenir; Fibonacci demosu, `languages` altında `fibonacci.asm` olduğu için `fibonacci-2.asm` olur. Yaptığınız değişiklik, imlecin yeri ve geri alma geçmişi kopyaya geçer; örnek dosyanın kendisi olduğu gibi kalır. Make an editable copy ise hiçbir şey değiştirmeden My files'a `my-<dosya adı>` adında bir kopya koyar. Fareyle bir satırın üzerine gelince düğmeler çıkar: kendi dosyalarınızda Rename ve Delete, örneklerde Make an editable copy, ikisinde de Download. Bir dosyaya, bir klasöre, ağacın boş bir yerine ya da bir sekmeye sağ tıklayınca bağlam menüsü açılır; bir örnek klasörünün menüsü yalnız klasörleri açar, kapatır, toplar ya da genişletir. Sekme menüsünde Close, Close others, Close all, Copy path, Download ve Duplicate ya da Make an editable copy bulunur. Sekmedeki nokta, dosyanın açıldığından ya da indirildiğinden beri değiştiğini gösterir.

My files'ta klasör açılabilir. My files'a, ağacın boş bir yerine ya da klasörlerinizden birine sağ tıklayıp New folder'ı seçin ya da New veya Rename kutusuna bir yol yazın: `lab3/odev1` yazmak `lab3` klasörünü ve içinde `odev1.asm` dosyasını açar; New kutusuna `lab7/` yazmak yalnız klasörü açar, bir dosyanın Rename kutusuna yazmak dosyayı o klasöre taşır. Bir klasörün menüsündeki New file here, kutuyu o klasörün yolu yazılı olarak açar. Klasörler önce gelir; adlarına göre, sayılar da sırasıyla dizilir (`lab2`, `lab10`'dan önce). Satırda ve sekmede dosyanın adı, ipucunda yolu görünür; aynı adlı iki sekme açıksa klasörleri de yazılır. Windows ve macOS'taki gibi büyük-küçük harf başka bir ad yapmaz: `LAB3/x.asm`, `lab3`'e girer; New ve Rename kutusu `odev.asm`'nin yanında `Odev.asm`'yi kabul etmez (Windows'taki gibi `ı`, `I` ve `i` tek harf sayılır; burada `İ` da öyle, bu yüzden Windows'un ya da bir Mac'in alacağı bir ad reddedilebilir); Open da böyle bir adı o dosya olarak alır. Kutu, bir zip'in Windows'a taşıyamayacağı adları (`: * ? " < > |`, `CON`, `NUL` ve öbür aygıt adları, nokta ile başlayan ya da biten bir ad, `.` ve `..`), iç içe 8'den fazla klasörü, 100 karakterden uzun bir adı (eklediği `.asm` ile birlikte) ve 240 karakterden uzun bir yolu kabul etmez, nedenini de söyler. Bir klasörün menüsünde New file here, New folder, Open file here…, Rename (F2), Delete (Del) ve Download as zip var; fareyle satırının üzerine gelince Rename ve Delete düğmeleri çıkar; ContextMenu tuşu ya da Shift+F10 bir satırın ya da bir sekmenin menüsünü klavyeyle açar, zip düğmesinde Enter da onun menüsünü açar. Bir klasörü yeniden adlandırmak ya da Rename kutusunda dosya adının önündeki klasörleri değiştirmek, içindekileri taşır; açık sekmeler değişiklikleri, imleci ve geri alma geçmişiyle birlikte yeni adı izler, kodun yanında tutulan `.md` de öyle. Bir klasöre taşınan dosya orada görünür, satırı da odakta kalır. Önceden kalmış böyle iki dosya yine açılır, ama iki dosyayı aynı ada düşürecek bir taşıma (yalnız büyük-küçük harfi farklı iki ad ya da eski bir sürümün yazdığı adlar) reddedilir; durum çubuğu iki dosyayı da yazar. My files'ta bir klasör olunca satırlar sürüklenebilir de: bir klasörün üstüne, bir dosyanın üstüne (o dosyanın klasörüne) ya da My files'ın üstüne (en üste). Sürükleme kendi grubunda kalır (My files, In this browser, `generated`); bir klasör kendi içine girmez, alınmış bir ad da değiştirilmez, reddedilir. Sürüklerken kapalı bir klasörün üstünde biraz beklerseniz klasör açılır. İçinde dosya olan bir klasörü silmek, kaç dosya olduğunu söyleyen ve önce onları zip olarak indirmeyi öneren bir pencere açar; boş bir klasör için yalnız onay sorulur. My files'ta hiç klasör yoksa Explorer eskisi gibi görünür ve eskisi gibi çalışır.

### Tarayıcıda saklanan dosyalar

Sayfa My files'ı klasörleriyle birlikte, `generated` klasörünü, açık sekmeleri, etkin sekmeyi ve imlecin yerini tarayıcının kendi deposunda (IndexedDB) saklar; sayfa yenilense de, tarayıcı kapatılıp yeniden açılsa da hepsi geri gelir. Bir klasör, son dosyası gittikten sonra da siz silene kadar kalır: boş klasörler dosyaların yanında ayrı bir listede durur. Basılacak bir düğme yok: değişiklik, yazmayı bıraktıktan 300 ms sonra, yazmaya devam ederken de en geç 2 saniyede bir kaydedilir; sekme arka plana geçince ya da kapanınca hemen yazılır. Sayfa yenilenirken ya da kapanırken son değişiklikler tarayıcının `localStorage`'ına da yazılır; tarayıcı sayfayı depo onları almadan kapatırsa, sayfa bir sonraki açılışta onları oradan alır. Tema ve panel genişlikleri de eskisi gibi hatırlanır; her dosyanın breakpoint'leri ve Watch listesi de `localStorage`'da saklanır.

Bunun kapsamadığı durumlar:

- Dosyalar yalnızca bu bilgisayardaki bu tarayıcıda durur. Başka bir tarayıcı ya da bilgisayar onları görmez. Her site kendi dosyalarını tutar: canlı site, `http://localhost:8000` ve `file://` ile açılan bir kopya dosyalarını paylaşmaz, ama aynı sitenin farklı yollarındaki iki workbench86 kopyası aynı dosyaları görür.
- Gizli pencere dosyaları pencere kapanana kadar tutar. Tarayıcının site verilerini silerseniz dosyalar da silinir; disk dolmak üzereyken tarayıcı da kendiliğinden silebilir. Sayfa, dosyaları silmemesini tarayıcıdan bir kez ister (`navigator.storage.persist()`); Chrome ve Safari buna kendileri karar verir, Firefox size sorabilir.
- Safari'yi yedi gün kullanıp bu arada workbench86'yı hiç açmazsanız Safari dosyaları siler. Safari kullanıyorsanız dosyalarınızın zip yedeğini alın (aşağıda).
- Ortak kullanılan bir bilgisayarda, aynı tarayıcıda workbench86'yı açan bir sonraki kişi dosyalarınızı görür. Kalkmadan önce gerekenleri indirin, gerisini My files'tan silin.
- İki workbench86 sekmesi aynı dosyaları kullanır, ikisinde de bunu söyleyen bir not çıkar. Bir sekmede değişen dosya öbür sekmede de değişir; o sekmede de değiştirildiyse orada olduğu gibi kalır. İki sekme aynı dosyayı aşağı yukarı aynı anda değiştirirse iki metin de kaybolmaz: ikinci kaydedilen, sonuna `-2` eklenmiş yeni bir ada geçer ve editörün üstündeki bir not bunu söyler. Açık sekmeler de ortaktır; sayfa yenilenince en son kaydeden sekmenin sekmeleri açılır. Bir sekmede açılan, yeniden adlandırılan ya da silinen klasör öbür sekmede de görünür. Bir sekmede taşınan dosya (yeniden adlandırılan ya da klasörüyle taşınan), My files'ta, `generated`'da ya da bağlı bir klasörde, öbür sekmede de taşınır, açık sekmesi de değişiklikleriyle birlikte yeni adı izler. Öbür sekmede taşınmayı duymadan yapılan bir değişiklik yeni ada gider; dosya orada da değiştiyse iki metin de kalır, bir not bunu söyler. Öbür sekmenin taşıdığı bir dosyanın ya da klasörün açık Rename kutusu kapanır ve nedenini söyler. Bir sekmede silinen dosya öbür sekmede açıksa orada açık kalır, bir not bunu söyler, bir değişiklik de dosyayı geri getirir. Adları yalnız büyük-küçük harfle ya da aksanların yazılışıyla ayrılan klasörler (iki sekmede aynı anda açılan ya da eski bir sürümden kalan) tek klasör olur: adı, tarayıcıda saklanan klasör listesinde önce nasıl geçiyorsa öyle yazılır, böylece bir sekmedeki yeniden adlandırma öbüründe de kalır; listede yoksa dosyalarının çoğu nasıl yazıyorsa öyle. Adı orada alınmış bir dosyaya `-2` eklenir, not da onu adıyla söyler. Bir sekmede konan ya da kaldırılan breakpoint, aynı dosyada öbür sekmede de hemen görünür; bir dosya için en son yapılan değişiklik geçerlidir. `-2` eklenerek yeni bir ada geçen dosya breakpoint'lerin bir kopyasını alır, ilk addaki dosya da onları korur. Watch listesi her sekmenin kendisinindir; sayfa yenilenince en son değişen liste geri gelir.
- Eski bir sürüm (v4.1 ve önceki tarihli kopyalar), klasördeki bir dosyayı düz listesinde tam yoluyla, `lab3/odev1.asm` olarak gösterir; açabilir, değiştirebilir, yeniden adlandırabilir ve silebilir. Boş klasörleri göstermez, onlara dokunmaz da; onun zip'i dosyayı `lab3_odev1.asm` olarak yazar. Bu sürümün yanında açık duran eski sürüm sekmesi, bu sürümün taşıdığı bir dosyayı değiştirirse eski adı yeniden yazar; değişiklik o adla, taşınan dosyanın yanında kalır, bir not da bunu söyler. Eski sekmeyi yenileyin ya da kapatın.

Tarayıcı sayfaya hiç depo vermezse (site verileri engelliyse, bazı gizli pencerelerde) ya da depo çalışırken bozulursa (örneğin disk dolunca) sayfa v2'deki gibi çalışır: dosyalar sayfanın belleğinde durur ve sayfa yenilenince gider, bir örnekte yapılan değişiklik o sekmede kalır, değiştirilmiş bir örneği kapatırken de sayfa onay ister. Editörün üstündeki bir satır bunu bir kez söyler. Depo 3 saniye içinde cevap vermezse (örneğin yeni açılmış yavaş bir bilgisayarda) sayfa vazgeçmez: kayıtlı dosyalarınız olmadan açılır, bunu söyler, depo cevap verince de dosyaları My files'a geri getirir. Bu arada açtığınız dosyalar yerinde kalır ve o andan sonra onlar da saklanır. Depoda daha yeni bir workbench86'nın dosyaları varsa o satır sayfayı yenilemenizi ister.

Dosyalar tarayıcıdan yine indirilerek çıkar: açık dosya için Download ya da `Ctrl+S`, hepsi için Download all as zip.

### My files bir klasörde (Chrome ve Edge)

Chrome ve Edge'de My files bilgisayarınızdaki bir klasör olabilir; programlarınız da orada sıradan dosyalar olarak durur. Fareyle My files satırının üzerine gelip (ya da klavyeyle o satıra gidip) klasör düğmesine basın ya da Explorer'a sağ tıklayıp Use a folder on this computer…'ı seçin; sonra bir klasör seçip sayfanın dosyaları düzenlemesine izin verin. Satırda `My files · <klasör adı>` yazar ve klasördeki `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyaları, içindeki klasörlerle birlikte, 4 kat derinliğe kadar listelenir. Gizli dosya ve klasörler (adı nokta ile başlayanlar, örneğin `.git`), 1 MB'tan büyük dosyalar ve ilk 300 dosyadan, 200 klasörden ya da bakılan 3.000 kayıttan sonrası listeye girmez; bir sınıra gelindiyse bir not bunu söyler. Böylece yanlışlıkla büyük bir klasör seçilse de sayfa kilitlenmez. Orada adını New kutusunun kabul etmeyeceği bir klasör (`aux`, `v1.`) dosyalarıyla birlikte dışarıda kalır, not onun adını da yazar. Tarayıcıda saklanan dosyalar da Explorer'da My files'tan sonra gelen In this browser klasöründe görünmeye devam eder.

`Ctrl+S` açık dosyayı klasöre, oradaki kendi klasörüne yazar; o klasör yoksa açar. Başka bir dosyada eskisi gibi indirir. Klasöre bundan başka yalnız Rename yazar (dosyayı başka bir klasöre de taşıyabilir, sürüklemek de öyle) ve New folder, o da boş klasörü orada hemen açar. Değişiklikler siz klasöre kaydedene kadar tarayıcıda tutulur, sayfa yenilense de kaybolmaz; sekmedeki ya da satırdaki nokta "klasöre henüz kaydedilmedi" demektir. New, Open, Duplicate, değiştirilen bir örnek ve Load files from a zip dosyalarını klasörün listesine ekler; bunlar diske `Ctrl+S` ile yazılır. Klasördeki bir dosyanın Delete düğmesi yoktur: dosyayı Explorer'da ya da Finder'da silin, My files da ona uyar. İçindeki bir klasörü yeniden adlandırmak, taşımak ya da silmek için de öyle.

Sayfa, penceresine her dönüldüğünde klasörü yeniden okur. Yalnızca klasörde değişen bir dosyada yeni metin görünür, yalnızca burada değişen dosya kaydedilmemiş olarak kalır. İki yerde de değişen bir dosyada buradaki metin korunur, editörün üstündeki bir not bunu söyler ve `Ctrl+S` klasördeki kopyanın üstüne yazmadan önce sorar. Sayfanın bilmediği bir dosyanın üstüne kaydederken de sorar. Kayıt dosyanın satır sonlarını ve UTF-8 BOM'unu korur; UTF-8 olmayan bir dosya Windows-1254 (Türkçe Windows) olarak okunur ve yine öyle yazılır, yeni bir dosya da Windows'ta CRLF satır sonlarıyla yazılır.

Sayfa klasörü hatırlar. Bir sonraki açılışta, Chrome sorduğunda her ziyarette izin vermeyi (Allow on every visit) seçtiyseniz kendiliğinden yeniden bağlanır; seçmediyseniz My files dosyaların son kopyalarını ve bir Reconnect düğmesini gösterir, `Ctrl+S` de izin ister. Klasör bulunamazsa (örneğin USB bellek takılı değilse) düğmede Try again yazar. Read the folder again ve Stop using this folder, My files satırında ve sağ tık menüsünde bulunur. Klasörü bıraktığınızda klasörün kendisine dokunulmaz; klasöre kaydedilmemiş değişiklikleri olan dosyalar My files'ta tarayıcı dosyası olarak kalır.

Firefox ve Safari'de File System Access API yok; klasör ayrıca yukarıdaki tarayıcı deposuna da ihtiyaç duyar. İkisinden biri yoksa klasör düğmesi de görünmez.

Aynı klasörü kullanan eski bir sürüm yalnız klasörün kendisini okur. İçindeki klasörlerin dosyalarını listesinden ve tarayıcıdaki kopyalarından çıkarır, diskteki dosyalara dokunmaz; klasöre kaydedilmemiş değişikliği olan bir dosya metnini korur, onun `Ctrl+S`'i ise bir şey yazmadan hata verir. Bu sürüme dönünce dosyalar yeniden okunur; iki yerde de değişen bir dosya bunu bir kez söyler.

### Zip yedeği

My files satırında, fareyle üzerine gelince çıkan zip düğmesi iki işlem sunar. İkisi Explorer'ın sağ tık menüsünde ve command palette'te de var ve her tarayıcıda çalışır:

- Download all as zip, bütün dosyalarınızı Explorer'daki klasörleri ve kendi klasörleriyle birlikte `workbench86-files.zip` adıyla indirir: `My files/lab3/odev1.asm`, `generated/`, kullanılan bir klasör varsa da onun adı ve `In this browser/`. Boş bir klasör zip'te ayrı bir klasör kaydıdır; zip açılınca her şey Explorer'daki gibi çıkar. Dosyalar sıkıştırılmadan, UTF-8 olarak, Windows'ta CRLF satır sonlarıyla yazılır. Eski bir sürümün Windows'un açamayacağı ya da uzantısı olmayan bir adı, Load files from a zip'in geri verdiği gibi yazılır (`aux.asm`, `aux_.asm`; `x.`, `x.asm` olarak); değişmesi gerekmeyen bir ad önce korunur, adı büyük-küçük harf ne olursa olsun ona dönüşen başka bir dosyanın sonuna `-2`, `-3` eklenir. Tarayıcı dosya saklayamıyorsa değiştirilen örnekler `edited examples/` altına girer. Bir klasörün kendi menüsünde de Download as zip var; yalnız o klasörü `<klasör>.zip` olarak indirir; bu zip tekrar yüklenince, adı ne olursa olsun, yine o klasör olarak gelir.
- Load files from a zip…, zip'teki `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyalarını klasörleriyle birlikte My files'a koyar ve ilkini açar. Baştaki `My files/` ya da `In this browser/` atılır; böylece bir yedek geldiği yere döner. Yedekteki `generated/` altındaki çevrilmiş dosyalar My files'ın en üstüne konur, `edited examples/` ise My files'ta klasör olur. My files'ta olan bir klasör, adının büyük-küçük harfi ne olursa olsun dosyaları alır; boş klasörler de gelir (bilgisayarınızdaki bir klasöre gelmez, orada dosyalar `Ctrl+S`'i bekler). Kökten başlayan ya da `..` içeren bir yol yüklenmez. Windows'un kabul etmediği bir adda, dosyanın ya da içinde olduğu bir klasörün adında, kabul edilmeyen kısmın yerine `_` gelir (`aux.asm`, `aux_.asm` olur; `lab3/aux/x.asm`, `lab3/aux_` klasörüne girer); iç içe 8'den fazla klasördeki bir dosya kendi adıyla en üste konur; editörün üstündeki not yeni yolları yazar: ilk üçünü ve kaç tane daha olduğunu. Adı, büyük-küçük harf ne olursa olsun, alınmış bir dosyanın sonuna `-2`, `-3` eklenir, durum çubuğu da yeni adların ilk üçünü aynı biçimde yazar. My files'ta aynı yol (büyük-küçük harf ne olursa olsun) ve aynı metinle, alacağı `-2`'li adla ya da Download all as zip'in o dosyaya verdiği adla ve aynı metinle zaten duran bir dosya tekrar eklenmez; yani aynı zip'i iki kez yüklemek bir şey eklemez, bir yedeği geldiği tarayıcıya geri yüklemek de. Windows Explorer'ın (Türkçe dosya adları dahil), Mac'te Finder'ın Sıkıştır komutunun ve `zip` aracının yaptığı zip'ler yüklenir. Bir zip'ten en fazla 300 dosya, dosya başına en fazla 1 MB alınır; 64 MB'tan büyük bir zip hiç okunmaz. Sayfa neyi dışarıda bıraktığını söyler.

Dosyalarınızı başka bir bilgisayara taşımak ya da tarayıcıyı temizlemeden önce bir kopyasını almak için kullanın.

### Markdown dosyaları

Bir `.md` dosyası kod olarak değil, belge olarak açılır: başlıklar, listeler, tablolar, kod blokları, alıntılar, kalın ve eğik yazı ve bağlantılar biçimlenir; üstüne yazılamaz. İlk kullanımı bir ödevdir: hoca içinde `odev.md` (görev) ve bir iskelet `.asm` olan bir zip dağıtır, Load files from a zip ikisini de My files'a koyar. Edit as text dosyayı editörde gösterir, Preview belgeye geri döner. Keep beside the code, başka bir sekme açıkken belgeyi editörün sağındaki bir bölmede tutar; bölmenin × düğmesi onu kapatır. `.md` dosyası assemble edilmez.

Dosyadaki hiçbir şey çalışmaz: HTML ve betikler metin olarak görünür, yalnız `http` ve `https` adresleri (yeni sekmede açılan) bağlantı olur, resimler yüklenmez, yerlerinde alt metinleri yazar. Okuyucu `app/render/markdown.js`'tir, kütüphane kullanmaz.

### Editör

Editör çok sekmeli; bir sekmenin ya da durum çubuğunun sağındaki dosya türünün üzerine gelince klasör ve dosya görünür. Hiç sekme açık değilken bir karşılama ekranı New file, Open a file from this computer ve Start with assignment PA01 seçeneklerini sunar; arkasındaki editör odak ve yazı almaz, Assemble, Reset ve Upload da bir dosya açmayı söyler ve yüklü programı, çalışıyor olsun olmasın, olduğu gibi bırakır; mesaj bir dosya öne gelince gider. Syntax highlighting assembly'yi ve transpiler'ın okuduğu beş dili kapsar. Bir mnemonic'in ya da register'ın üzerine gelince ne işe yaradığı görünür; bir label'ın ya da başka bir ismin üzerine gelince diğer kullanımları vurgulanır. `B` ya da `W` olmadan `MOVS`, `STOS`, `LODS`, `CMPS`, `SCAS` ve `SEG`, bu assembler'ın komut olarak kabul etmediği MASM kelimeleridir: komut yerinde renklendirilmezler, üzerlerine gelince yerine ne yazılacağı görünür (`MOVSB` ya da `MOVSW`; `SEG` için programın segment'i, `0080H`). Başka yerde, örneğin `MOVS:` label'ında, `MOVS EQU 6` ya da `MOVS ORG 0100H` ismi olarak ve `JMP MOVS`'ta, assembler onları isim sayar; editör de öyle. Operand'daki `SEG` de kabul edilmez; bir atlamanın, çağrının ya da döngünün hedefinin tamamı olması dışında.

`Enter` yeni satırı üstteki satırın girintisiyle, `.asm` dosyasında satır başındaki bir etiketten sonra kod sütunundan (8 boşluk) başlatır; `Shift+Enter` satırı en soldan başlatır. Ghost completion `.asm` sekmelerinde çalışır. Satırın başında mnemonic'leri ve satır başlatabilen directive'leri (`ORG`, `DB`, `DW`, `END`, `INCLUDE`) önerir; `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ`, `LOOPNZ` ve sekiz atlamanın öbür adları (`JNA`, `JNAE`, `JNB`, `JNBE`, `JNG`, `JNGE`, `JNL`, `JNLE`) aynı harflerle başlayan öbürlerinden sonra gelir (`AD`, `ADD`'yi; `JN`, `JNC`'yi önerir). `PUSH` ya da `JNA` gibi zaten tam olan bir kelimeye öneri gelmez. Birden fazla kelime uyuyorsa `Alt+Down` ve `Alt+Up` sonrakini ve öncekini gösterir; böylece hepsine ulaşılır: `AD`'den sonra `Alt+Down` `ADC`'yi gösterir, `PUS` önce `PUSH`'u, sonra `PUSHF`'i ve `PUSHA`'yı. Operand alanında önce register'ları, sonra label'ları ve `EQU` isimlerini, en son `PATCALLS.INC` sembollerini önerir; port yazılacak yerde (`OUT`'tan sonra ve `IN AL,`'den sonra) önce kartın portları, sonra `DX` gelir. `Tab` öneriyi kabul eder; öneri yoksa bir sonraki sekme durağına (8 sütunda bir, editörün tab boyu) gider, seçim varsa seçili satırları içeri alır.

Bul ve değiştir, editördeyken `Ctrl+F` ile açılır. Düz metin arar, düzenli ifade (regex) kabul etmez. Büyük-küçük harf düğmesi açık değilse harf farkına bakmaz. Replace ve Replace All düğmeleri de var. `Enter` sonraki, `Shift+Enter` önceki eşleşmeye gider. `Ctrl+Shift+P` ile açılan command palette, 31 komut arasında bulanık eşleşmeyle (fuzzy match) arar: assemble, yazarken bulunan sonraki ve önceki hata, Problems, tanıma gitme, PATCALLS.INC (built-in), run, step, geri ve ileri adım, imlecin satırına breakpoint, reset, tema, Ports, Export/Import, ISA rehberi, Connect Device, Upload Program, iki zip işlemi dahil dosya işlemleri, sekme kapatma, bütün panelleri katlayıp açma, Settings, dosyaları, debug panelini ve bayt sütununu gizleyip gösterme.

Geri alma (undo) geçmişi tarayıcının değil, editörün kendisinin. 200 durum tutar; `Ctrl+Z` ile `Ctrl+Y` yalnızca editörde çalışır ve sekme değiştirince geçmiş sıfırlanır.

Assembler hata bulduğunda mesajlar editörün üstündeki bir şeritte, her biri bir satırda, görünür, hatalı satırların numarası kırmızıyla işaretlenir, editör de ilk hataya kayar. İki ya da daha çok hatada durum çubuğu kaç hata olduğunu ve ilkini gösterir, örneğin `3 errors. Line 6: Unknown name SZTABLEX`; üstüne gelince de bu satır görünür. Tek hatayı olduğu gibi gösterir. Uzun bir liste şeridin içinde kayar, yaklaşık beş hata boyundadır ve ilk hatadan başlar; altta yarım kalan satır devamı olduğunu gösterir. `Tab` listeyi geçip şeridin ×'ine (Dismiss the errors) gider; × odağı editöre geri verir. Problems aynı hataları her biri bir satırda listeler. Ekran okuyucuya bütün liste değil, durum çubuğundaki satır bir kez ve araya girmeden okunur; seçip kopyalamak için tıklanınca odak alan listenin adı Errors'tır. `F1` ISA referans rehberini açar; rehberde Overview, Registers, Instructions, Addressing ve I/O & Peripherals sekmeleri var.

`.asm` sekmesi siz yazarken de denetlenir. Yazmaya ara verince metin hiçbir şey yüklenmeden assemble edilir: register'lar, bellek ve durum çubuğu olduğu gibi kalır. Assemble olmayacak bir satırın numarası kırmızı olur, kodunun altına dalgalı bir çizgi çekilir; ikisinden birinin üstüne gelince mesaj görünür. Yazmakta olduğunuz satır, imleç o satırdan çıkana kadar işaretlenmez; o satıra değmeyen bir değişiklik, örneğin başka bir workbench86 sekmesinden gelen, işaretlerini bırakır; üste satır eklerse yazdığınız satır onlarla kayar ve yine işaretlenmez. Sekmelerin sağındaki düğme ✓ ya da hata sayısını gösterir ve editörün altındaki Problems sekmesini açar. `F8` sonraki işaretli satıra, `Shift+F8` öncekine gider. Assemble yine bütün hataları şeritte gösterir; şerit o dosyadaki bir sonraki düzenlemeye kadar, Check while typing kapalıyken de, ya da öne başka bir dosya gelene kadar kalır: satır numaraları assemble ettiği metnin numaralarıdır. Durum çubuğundaki satır da onunla gider. Bir Markdown sekmesinde ya da açık dosya yokken reddedilen bir Assemble'ın ve reddedilen bir Upload'un mesajı da aynı yoldan gider; o zamandan beri şeride gelen başka bir mesaj, örneğin bir klasör hatası, kalır. 256 K karakterden uzun ya da denetimi yarım saniyeden uzun süren bir dosya yazarken denetlenmez (düğmede … görünür). Settings'in View sekmesindeki Check while typing bu denetimi kapatır.

Problems sekmesi, editörün altındaki panelde Terminal'in yanındadır. Düğmenin saydığı hataları her biri bir satırda listeler, örneğin `Line 14: Unknown label HERE1`. Bir satıra tıklamak ya da `Enter` imleci o satırın başına götürür ve mesajı gösterir, `F8` gibi. `Escape` editöre döner, panel açık kalır. Liste siz yazdıkça ve sekme değiştirdikçe güncellenir. Hata yoksa No problems yazar. `.asm` olmayan bir sekmede hataların yalnız `.asm` dosyalarında arandığını söyler ve sekmede sayı görünmez. Denetimin çalışmadığı yerde, yani Check while typing kapalıysa, dosya denetim için fazla uzunsa ya da dosya `.inc` veya `.txt` ise (Assemble bunları da assembly sayar), listeyi Assemble doldurur: o dosyanın son Assemble'ının hatalarını, kırmızı numaraların gösterdiği satırları, bir sonraki Assemble'a kadar gösterir. Satırların üstündeki bir cümle bunu söyler. Kırmızı bir numaranın üstüne gelmek ve `F8` de mesajlarını gösterir. Bir hatanın üstüne satır eklenir ya da silinirse satırı da kırmızı numarası da onunla kayar; o zamandan beri değişen bir satırdaki hata ikisinden de bir sonraki Assemble'a kadar kalkar, satırların üstündeki cümle de değişen satırların onu beklediğini söyler. Bütün hatalar böyle kalkınca sekmede sayı görünmez ve liste hata yok demez, yeniden Assemble etmeyi söyler. İki yeri birden değiştiren tek bir adım, örneğin hızlı düzeltmeleri geri alan bir Undo ya da Replace All, aradaki satırların hatalarını korur; assemble edilen metne geri dönen bir Undo da bütün hataları geri getirir. Üstüne satır eklenip kalktıkça odaktaki satır odağı korur; satırı bir an kaybolan hataya odak geri döner. Sayfa yenilenince panel yine Terminal'le açılır. Sağındaki × paneli gizler. Editör sütunu darsa terminalin G, T ve Copy düğmeleri panel başlığının ikinci satırına iner ve panel bu satır kadar uzar; terminalin metni yüksekliğini korur.

Mac'te `Cmd+tık`, öbür sistemlerde `Ctrl+tık` bir adın tanımlandığı yere gider: etikete, `EQU` adına ya da `DB` veya `DW` satırına. İki kez tanımlanmış bir adda, assembler'ın okuduğu gibi, tıklanan yerin üstündeki tanıma, üstte yoksa sonuncusuna gider. `INCLUDE PATCALLS.INC` satırında ya da programın kendisinin tanımlamadığı bir PATCALLS adında PATCALLS.INC (built-in) açılır: her adı, değerini ve ne olduğunu anlatan bir satırı gösteren, workbench86'nın kendi tablosundan yazılmış, salt okunur bir sekme. Bu, dersin dosyası değil. Tuş basılıyken fare böyle bir adın üstüne gelince tıklamanın nereye gideceği yazar (yazarken denetim için fazla uzun ya da yavaş bir dosyada yalnız orada bir tıklamadan sonra, bir sonraki düzenlemeye kadar); hiçbir yerde tanımlanmamış bir ada tıklanınca da bu söylenir. Command palette'te imleçteki ad için Go to Definition ve Open PATCALLS.INC (built-in) var. Sekme saklanmaz, indirilmez, assemble edilmez, karta yüklenmez; sayfa yenilenince kapanır.

### Debug paneli

<img src="docs/screenshots/debugger.png" width="420" alt="fibonacci.asm 52 adım çalıştıktan sonra workbench86'nın debug paneli. Çalıştırma düğmelerinin altında kartlar kaydırılabilen tek bir sütunda dizili: current instruction, general purpose, segment ve control register'lar, flag satırı, PAT Display, 0080:FFF0'daki stack ve 0080:3000'deki Memory kartı. Memory kartında ilk Fibonacci sayıları 00 01 01 02 03 05 08 0D yazılı. En altta Execution Trace, Watch ve I/O Log kapalı duruyor.">

Sağdaki panel, katlanabilir kartlardan oluşan bir sütun. Kapalı bir kartın başlığı ne tuttuğunu yine söyler: Stack SS:SP'yi, Control set olan bayrakları, Memory gösterdiği adresi.

| Kart | İçerik |
|---|---|
| Current instruction | Mnemonic, komutun etkisinin sade bir anlatımı ve son Step'in AX, BX, CX, DX, SP, IP ve FLAGS'te yaptığı değişiklik. Bayt sütunu açıkken mnemonic'in altında az önce çalışan komutun byte'ları gelir: her biri kendi alanının adıyla (`ES:` ya da `REP` gibi bir prefix, opcode, ModRM, displacement, immediate), ModRM byte'ının üç parçası da bit olarak ve her birinin ne dediğiyle. Altında en son uyarı ya da not (bkz. [Uyarılar](#uyarılar)). Bu kart katlanamaz |
| General purpose registers | High ve low byte'larıyla AX, BX, CX ve DX, ardından SI, DI, SP ve BP. Değişen register yanıp söner |
| Segment registers | CS, DS, SS, ES |
| Control | IP, hex olarak FLAGS ve CS:IP'nin 20 bitlik fiziksel adresi. Altında OF, DF, IF, TF, SF, ZF, AF, PF, CF bayrakları; set olanlar yanar |
| PAT Display | INT 28H metin çıktısının son 8 karakteri, 7 segment display olarak çizilir |
| LEDs | Applications Module'ün `UPORT1` (90H) ve `UPORT2` (92H) üzerindeki iki LED çubuğu, solda bit 7. Model bir biti çıkış olarak sürüyorsa ve program oraya 1 yazdıysa o LED yanar; giriş olan bit kesik çizgili bir halka olarak çizilir. Port 1'de `UPORT1CTL`'de 1 olan bitler çıkıştır, Port 2 ise `UMODEREG` 00H iken giriştir. Satırın sonundaki sayı latch'tir, porta en son yazılan byte |
| Keypad | 0'dan F'ye tuşlar. Bir tuş, etiketinin ASCII kodunu (harfler büyük) `INT 28H` `GETIN`'in okuduğu klavye kuyruğuna ekler; kuyruk tuşların altında görünür. Clear kuyruğu boşaltır |
| Stack | SS:SP'den yukarı doğru 16 word, SP'deki word işaretli |
| Memory | Hex ve ASCII olarak 64 byte, satır başına 8 byte. `seg:off` ya da 0080 segmentinde bir offset yazıp View'e veya `Enter`'a basın; varsayılan adres 0080:0100. Föydeki yazım da olur: segment register'ı ve isteğe bağlı `H` ile `DS:1000H`, ya da `[1000]`. IP ve SP düğmeleri görünümü CS:IP'ye ya da SS:SP'ye bağlar; View ya da `Enter` bu bağı bırakır ve yazılan adresi gösterir. Değişen byte'lar vurgulanır |
| Execution Trace | Step ile çalışan komutlar ve register farkları. 500 kayıt tutar, son 80'ini gösterir |
| Watch | En fazla 16 ifade (17.'si eklenmez, durum çubuğu bunu söyler): bir register adı, `0080:1000` gibi hex bir `seg:off`, `DS:1000` ya da `DS:1000H` gibi segment register'ı ve offset, DS içinde `1000` ya da `[1000]` gibi hex bir offset, `[SI]` gibi köşeli parantez içinde bir register ya da bir label (adresi ve CS:label'daki byte gösterilir). Liste sayfa yenilenince geri gelir; tarayıcının deposu doluysa ya da engelliyse editörün üstündeki bir satır bunu söyler ve liste sayfa açık kaldıkça durur |
| I/O Log | Son 30 IN ve OUT işlemi, üstünde son 60 işlemin zaman şeridi |

Current instruction başlığındaki Cycle, çalışan komutların sürdüğü 80286 saat çevrimi sayısıdır; Instr ise komut sayısıdır. Kartların üstündeki Time, Cycle'ın, yanında seçilen işlemci saatine (değiştirilmezse 8 MHz) bölünmesi ve buna `WT1MS`, `WTNMS` ve `TONE`'un beklediği sürenin eklenmesiyle bulunur. Çevrim sayıları 80C286 veri sayfasının (Renesas FN2947) gerçek kip sütunundan alınır ve bekleme durumu olmadığını varsayar; veri sayfası, gerçek programların ortalama yüzde 5 kadar daha uzun sürdüğünü de ekler. Öteki `INT 28H` çağrılarının içindeki kod ve timer'ı bekleyen `HLT` sayılmaz; kartın saati de henüz doğrulanmadı. Back ve Fwd, Cycle ile Time'ı adımla birlikte geri ve ileri alır. Stopwatch, Zero düğmesine basıldığından (ya da Assemble'dan) beri geçen süreyi gösterir. Programın bir bölümünü ölçmek için o bölümden önceki bir breakpoint'te durup Zero'ya basın, sonra bölümden sonraki bir breakpoint'e kadar Run edin. Back ile Zero noktasının öncesine gidilirse kronometre baştan saymaya döner. Execution Trace, Watch ve I/O Log başta kapalıdır. Bir kartı kapatıp açmak için başlığına tıklayın.

### Çalıştırma düğmeleri

Assemble için `Ctrl+Enter`'a ya da düğmeye basın. `.c`, `.cpp`, `.py`, `.java` veya `.go` sekmesinde aynı düğmenin üstünde Translate to ASM yazar (bkz. [Transpiler](#transpiler)). Bir örnek açıldığında ya da sekmesine geri dönüldüğünde assemble edilir ve simülatör sıfırlanır. Kendi dosyalarınız ve `languages` örnekleri Assemble'a basmanızı bekler.

Step tek komut çalıştırır. `REP` ön ekli bir string komutu tek Step'te sonuna kadar çalışır. `← Back` son Step'i (ya da son Run'ı) geri alır, `Fwd →` ise Back ile geri alınan adımı yeniden yapar; bu yüzden Fwd ancak Back'ten sonra kullanılabilir. Back'in ipucu kaç adım geri gidilebileceğini (örneğin `(52 steps to undo)`), Fwd'ninki kaç adımın yeniden yapılabileceğini söyler. Sıradaki komutun satırı görünmüyorsa editör o satıra kayar.

Run serbest çalışmayı başlatır, Pause durdurur. Hız 5, 20, 100 ya da 500 Hz olabilir; Max ise komutları 500'lük gruplar halinde çalıştırır. Varsayılan 20 Hz. Run sırasında editör satırı izler; 100 Hz ve üstünde saniyede en çok beş kez kayar; kendin kaydırırsan ya da editörde bir tuşa basarsan görünüm, Run, Step, Back ya da Fwd'ye basana ya da yeni bir Assemble veya Reset başarılı olana kadar olduğu yerde kalır. Run kendi komutları için geçmiş kaydetmez; bkz. [Simülatör nasıl çalışıyor](#simülatör-nasıl-çalışıyor). MUART timer'ını ya da `WTNMS`'yi kullanan bir program Max'ten düşük bir hızda çalışırken durum çubuğunda `Tip: use Max speed (this program uses the MUART timer)` (ya da `WTNMS`) yazar, çünkü ikisi de çalışan komut sayısına göre ilerler ve düşük hızlarda dakikalar sürer.

Reset editördeki metni yeniden assemble eder; klavye kuyruğunu, timer'ı ve bekleyen interrupt'ları temizler, piezoyu susturur. Bir snapshot'a geri dönmez. Assemble (dolayısıyla Reset de) Timer 1'i durdurur, bekleyen interrupt'ı siler, motorun disk encoder'ını ve ADC'yi sayfa yeni açılmış gibi başa alır; Import da byte'larını yüklemeden önce aynısını yapar. Böylece Reset'ten sonra bir program, kendinden önce ne çalışmış olursa olsun sayfa yeni açılmış gibi çalışır. Editördeki metin assemble edilemezse eski program duraklatılmış olarak kalır: sesi ve beklemesi bir sonraki Run ya da Step'te sürer.

Bir satır numarasına tıklayınca o satıra breakpoint konur ya da kaldırılır. Editörde `F9` ya da command palette'teki Toggle Breakpoint on This Line aynı işi imlecin satırında yapar; ardından durum çubuğu satırı ve dosyada kaç breakpoint olduğunu söyler, örneğin `Breakpoint on line 12 set (5 in all).`; pencere darsa daha kısa söyler. Tooltip'i hepsini sıralar, ekran okuyucu da listeyi okur (satır numaralarını okuyamaz). Breakpoint `.asm` dosyaları içindir: `.c` ya da `.md` dosyasında ve PATCALLS.INC'te (built-in) tıklama ya da `F9` bunu durum çubuğunda kırmızıyla söyler; eski bir workbench86'nın orada koyduğu breakpoint yine kaldırılabilir. Her dosyanın breakpoint'leri kendisinindir ve sayfa yenilenince geri gelir. My files'ta yeniden adlandırma ya da taşıma onları da götürür. Bir kopya aslınınkilerle başlar, asıl dosya da kendininkileri korur: bir örnek düzenlenince oluşan kopya, Make an editable copy ve Duplicate. Yeni bir dosya, silinmiş bir dosyanın adını alsa bile breakpoint'siz başlar; dosya silinince breakpoint'leri de silinir. Stop using the folder onları her dosyanın metniyle birlikte saklar: klasör bu sekmede ya da başka bir sekmede yeniden bağlanınca o zamandan beri değişmemiş dosyaya geri gelirler, değişmiş dosya breakpoint'siz başlar. Son değişen 50 dosyanın her birinde en fazla 100 satır saklanır. Tarayıcının deposu doluysa ya da engelliyse editörün üstündeki bir satır bunu bir kez söyler, Watch satırları da saklanamıyorsa onları da sayar; breakpoint'ler sayfa açık kaldıkça durur.

Metin değişince breakpoint kendi satırını izler: yazarken, yapıştırınca, Undo'da, Replace All'da, My files'taki bir dosyanın üstüne Open'da, yeniden Translate to ASM'de (yazdığı dosyada), bağlı klasörden ya da başka bir workbench86 sekmesinden gelen değişiklikte. Üstüne satır eklenir ya da üstünden satır silinirse breakpoint de kayar; düzenlenen satırdaki breakpoint o satırda kalır, silinen satırdaki gider. Tek değişiklikte yer değiştiren satır, örneğin ters sırayla yapıştırılan iki satır, breakpoint'ini de götürür; kesip yapıştırmak ise iki değişikliktir, kesme breakpoint'i siler. Birkaç satır tek seferde başka satırlarla değiştiyse eskilerin birincisi yenilerin birincisine gider, yeni satır kaldıkça böyle sürer. Buna yalnızca metin bakar: üç `NOP` gibi aynı satırlar arasında breakpoint'li olan silinince sonuncusu gitmiş sayılır ve breakpoint kalır; yanındakinin aynısı olarak yazılan yeni satır da o satır sanılabilir, o zaman üstündeki breakpoint o satırın komutunda durur. Undo silinen satırı geri getirir, breakpoint'ini getirmez. Komut olmayan bir satırdaki breakpoint Run'ı hiç durdurmaz; örneğin label'dan sonra basılan `Enter` komutu alt satıra taşıyınca label'ın satırında kalan breakpoint. İki workbench86 sekmesi bir dosyanın breakpoint'lerini, metnini gösterdikleri gibi aynı gösterir; son yapılan değişiklik geçerlidir. Öbür sekmede breakpoint'ler yeni metin oraya ulaşınca kayar; bu sekmede kaydedilmemiş yazı varken orada konan breakpoint burada o yazının üstüne taşınır. Bir sekmede silinen dosya, açık kaldığı sekmede breakpoint'lerini korur; bir sekmede Stop using the folder onları iki sekme için de saklı tutar.

Run, öndeki sekme hangisi olursa olsun, assemble edilen dosyanın breakpoint'lerinde durur. Dosya Assemble'dan sonra değiştiyse programın satırları her değişiklikte breakpoint'lerle aynı adımlarla kayar; böylece breakpoint, bir satır taşındıktan ya da kopyalandıktan sonra da, silinen ya da kesilen bir satır Undo ile geri geldikten sonra da, değişiklik başka bir workbench86 sekmesinden geldiğinde de çizildiği satırın komutunda durur. O zamandan sonra eklenen bir satırdaki breakpoint bir sonraki Assemble'a kadar hiçbir yerde durmaz. Breakpoint, Step'i değil Run'ı durdurur; durma o satırdaki komut çalışmadan önce olur ve durum çubuğunda `Breakpoint: line n` yazar. Assemble'dan sonra bir değişiklik olduysa bu n, editörün IP'nin satırı diye gösterdiği satır ve bayt sütununun satırları, komutun satırının şimdi bulunduğu yerdir; satır yer değiştirdiyse de öyle. Durduktan sonraki bir değişiklik n'yi günceller; değişiklik satırı sildiyse durum çubuğu bunu söyler. Bir Run'ın durduğu breakpoint'ten başlayan Run o satıra yeniden bakmaz; böylece bir breakpoint'ten Run ile devam edilir. Interrupt'ın alındığı adımda handler'ın ilk komutu da çalışır; bu yüzden handler'da durmak için breakpoint'i ikinci komutunun satırına koyun.

Durum çubuğunun solundaki etiket READY, RUNNING, HALTED ya da ERROR gösterir. `INT 28H` EXIT ve `HLT` programı durdurur. Tek istisna: IF set ve timer 1 açıkken, timer 100 sayım içinde sıfıra inecekse ve `INT 25H` vektörü yazılmışsa `HLT` timer interrupt'ını bekler; sonra handler çalışır ve program `HLT`'den sonra devam eder. Sıfıra bölme, sığmayan bir bölüm ya da bilinmeyen bir opcode programı ERROR ile durdurur; simülatör INT 0'a gitmez. Durum çubuğu son mesajı gösterir. Konan bir breakpoint'inki ya da Translate to ASM'inki gibi sayı içeren bir mesaj, çubuğa bütün olarak sığan en uzun biçimiyle gösterilir; mesaj kesilmiş ya da kısaltılmışsa tamamını okumak için üzerine gelin.

### Uyarılar

Program çalışırken simülatör dört durumu Current instruction kartının altına yazar. Programı hiçbir zaman durdurmaz; hiçbir register'ı, byte'ı ya da portu değiştirmez. Yalnız komutların kullandığı bellek adreslerine bakar.

| Tür | Ne zaman |
|---|---|
| Warning | `POP`, `RET`, `IRET`, `POPF` ya da `POPA`, hiçbir şeyin push etmediği bir yığın word'ünü alır: fazladan bir `RET` ya da `PUSH`'u olmayan bir `POP` |
| Warning | Program kendi komutlarının üstüne yazar: yığın aşağı doğru koda kadar inmiştir ya da bir işaretçi yanlıştır |
| Warning | Bir komut, programın komutu olmayan bir yerde başlar: program `EXIT` olmadan sonunu geçmiş, verisine girmiş ya da yanlış bir adrese atlamış veya dönmüştür. Donanım rehberi bunu kartta `ERROR 30`'un (Invalid Opcode) nedeni olarak verir. Çalışma programın dışına çıktığında bir kez yazılır, dışarıda kaldığı her adımda tekrarlanmaz |
| Note | Program hiç yazmadığı ve programın parçası olmayan bir belleği okur. Lab programlarının çoğu bunu bilerek yapar: girdileri `G`'den önce kartta monitörle girilir. Burada o bellek 00 okunur. Her adres için bir kez yazılır. 0080:0000'ın altındaki sistem RAM'i (lab föyündeki bellek haritasında 00000H-007FFH: vektörler ve monitörün verileri) bunun dışındadır |

En son uyarı (uyarı yoksa en son not), kaynak satırı ve o ana kadarki uyarı ve not sayısıyla birlikte gösterilir; üstüne gelince son birkaçı görünür. Çalışma programın dışındayken yalnız ilk iki tür yazılır, aynı uyarı bir kez yazılır, Import'tan sonra da bir sonraki Assemble'a kadar hiçbir şey yazılmaz. Uyarı, ona yol açan adıma aittir; `← Back` onu adımla birlikte geri alır. 53 örnek programın hiçbiri uyarı vermez; 10'u bellekten okuduğu girdi için bir not alır. `DB` ile byte olarak yazılmış kod veri sayılır; onu çalıştırmak üçüncü uyarıyı verir.

### Settings ve kartlar

Sağdaki kartlar başlıklarına tıklanınca ya da başlıkta `Enter` veya `Space`'e basınca açılıp kapanır. İlk açılışta register'lar açıktır (Current instruction, genel amaçlı register'lar ve bayraklarıyla birlikte Control), öbür kartlar kapalıdır; hangi kartı açıp kapattığınızı tarayıcı hatırlar. Kapalı bir kartın başlığı panelin altındaki bir sıraya geçer, böylece açık kartlar üstte bir arada durur; açılan kart kendi yerine döner. Assemble, Back, Step, Fwd, Run, Reset ve hız seçiminin bulunduğu çubuk panel kayarken üstte kalır.

Üst çubuktaki Settings düğmesi dört sekmeli bir pencere açar:

- General: tema, How to use sayfasının dili ve Time için işlemci saati. ⋮ menüsünün Theme maddesi, How to use'un TR | EN düğmesi ve Time'ın yanındaki saat listesi aynı seçimdir.
- View: yazarken denetim (açık ya da kapalı), satır numaralarının yanındaki bayt sütunu (her satırın son Assemble'daki adresi ve byte'ları; yalnız assemble edilen sekmede; açıkken Current instruction son komutun byte'larını alanlarına ayırır), Memory ve Stack kartlarının belleği nasıl gösterdiği, Memory kartının her Step'in yazdığını gösterip göstermediği, kapalı kartların nerede durduğu (alttaki sırada ya da kendi yerinde) ve kartları ilk açılıştaki gibi açan bir düğme.
  - Memory ya 64 byte'lık dökümü ya da programın verisini gösterir: programın tanımladığı veri etiketinin adıyla (`ARRAY 0080:0114 01 02 03 ...`) ve programın 0080 segmentinde yazdığı öbür byte'lar, yığın hariç. Programın verisi seçiliyken kartın üstündeki Program ve All düğmeleri ikisi arasında geçer.
  - Stack ya SP'den yukarı word'leri ya da işaretli bir görünümü gösterir: SP'nin altındaki dört boş word, SP ve 0080:FFF0'dan beri push edilen word'ler.
  - Memory'nin yanındaki ikinci seçim, What a Step wrote, seçilmedikçe gizlidir (hidden). Shown seçiliyken bir Step'ten sonra Memory kartı adımın yazdığı byte'ları işaretler; görünmüyorlarsa, kart IP'yi ya da SP'yi izlemiyor ve View ile seçilmiş bir adresi göstermiyorsa, onlara gider. Kartın altındaki satır oraya ne gittiğini ve hangi adres register'ları üzerinden gittiğini söyler: `Last step: AL → DS:1006 (BX+SI+4), was 00, now 34`. Register kartları aynı register'ları işaretler (değerinki mor, adres register'ları mavi); dökümde SI, DI, BX, BP ve SP'nin gösterdiği byte'ların üstünde de adları yazar. Back'ten sonra satır bir önceki adımı, Fwd'den sonra yeniden yapılan adımı, bir Run'dan sonra da Run'ın kaç byte'ı nereye yazdığını söyler. Komuttan önce alınan bir kesmenin de kendi satırı vardır: `the interrupt pushed FLAGS, CS and IP → SS:FFEA (SP), 6 bytes`. Satır register'ları söyleyemediğinde, örneğin komut kendi byte'larının üstüne yazdıysa, adımın kaç byte'ı nereye yazdığını söyler. Satırdaki adrese (`DS:1006`) tıklanınca o yer dökümde görünür.
- Ports: bkz. [Portlar ve çevre birimleri](#portlar-ve-çevre-birimleri).
- Export / Import: aşağıya bakın.

Her seçim hatırlanır. Hiçbiri yapılmadıysa sayfada bayt sütunu ve bir Step'in yazdığını söyleyen satır yoktur, Memory kartı dökümü, Stack kartı da listeyi gösterir. General ve View ne assembler'ı ne de simülatörü değiştirir; Ports'taki Write ve Import ise eskisi gibi değiştirir.

### Dışa ve içe aktarma

Settings'in Export / Import sekmesi programı, 0080 segmentindeki simülatör belleğinin `addr: bb bb ...` biçiminde bir dökümü olarak gösterir: satırda 8 byte, satırlar 8'in katı bir adresten başlar, en üstte de programın nereden başladığını söyleyen `; start 0300` gibi bir satır vardır. Döküm programın kodunu ve verisini, en küçük adresinden en büyüğüne kadar kapsar; kodun ardındaki bir tablo ya da ayrı bir veri `ORG`'u da içindedir. Import'tan sonra içe aktarılan byte'ları kapsar; dökümün üstündeki satır hangisi olduğunu söyler. Tamamı sıfır olan satırlar atlanır, programın başladığı satır dışında; böylece bu metnin Import'u aynı byte'ları ve aynı başlangıcı verir. Copy dökümü panoya kopyalar. Download dökümü `workbench86_program.hex` adıyla kaydeder; dosyada Intel HEX değil, bu sade döküm vardır.

Import, Export'un biçimini ya da Intel HEX kayıtlarını okur; metin yapıştırılabilir ya da en çok 1 MB'lık bir `.hex` veya `.txt` dosyasından yüklenebilir. Browse en çok 65.280 byte'lık bir `.bin` dosyası da alır ve onu 0080:0100'den başlayarak olduğu gibi yükler. Assemble gibi Run'ı durdurur, belleği temizler; register'ları, portları, kartları ve geçmişi baştan başlatır. Program metnin söylediği yerden (Export'un `; start` satırı ya da Intel HEX'in başlangıç kaydı), yoksa 0100'e byte geldiyse 0100'den, gelmediyse en küçük adresli satırından ya da kaydından başlar. Editörün üstündeki bir not kaç byte'ın hangi dosyadan geldiğini ve programın nereden başladığını söyler; durum çubuğu da bunu, başlangıç önde olmak üzere söyler (`Start 0300: imported 18 bytes from prog.hex.`). Editördeki metin ve breakpoint'leri içe aktarılan byte'lara uygulanmaz; `F9` de bir breakpoint'in Assemble ya da Reset'ten sonra geçerli olacağını söyler. Assemble, Reset, bir örneğe tıklamak ya da Upload and Run, editördeki program assemble edilebiliyorsa onların yerine onu koyar; not da içe aktarılan programın gittiğini söyler. Ekran okuyucu notun söylediği her şeyi duyar: durum çubuğundan ve görünmeyen ikinci bir canlı bölgeden.

- Export'un biçiminde bir satır, en çok dört hex haneli bir adres, iki nokta üst üste ve iki hex haneli byte'lardır (`0100: B8 34 12`). Bu satırların ve `; start 0300` satırının (ya da `// start 0300`) sonunda yorum olabilir, başka satırlar atlanır, iki kez verilen bir yerde son verilen byte kalır. Görünmeyen bir karakter, örneğin bir PDF'ten ya da bir sohbetten kopyalanan sıfır genişlikli boşluk, boşluk olarak okunur.
- Boş satırlar ve yorumlar dışındaki ilk satırı bir kayıt olan metin, ya da hiç satırı olmayıp o satırı iki nokta üst üste ile başlayan metin, Intel HEX olarak okunur. Adreslerinin nasıl okunduğu [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#import-and-export) dosyasında.
- Bir sorun varsa hiçbir şey yüklenmez; pencere (Open'da durum çubuğu) sorunu ve satırını söyler: başka biçimde bir byte ya da adres (`0100H:`, `O100:`); eksik bir adres ya da iki nokta üst üste, ya da onun yerinde başka bir işaret (`0100 B8 34 12`, `0100. B8 34 12`); FFFF'i aşan ya da checksum'ı yanlış bir satır veya kayıt; başka biçimde bir başlangıç satırı (`; start 0300H`, `; start O300`); okunamayan bir dosya. `start` ile başlayan bir yorum, sonraki kelimesi (bir işaretten ya da `at`, `from`, `address` veya `is`'ten sonra) bir adres gibi okunuyorsa başlangıç satırıdır (en az biri rakam olan hex haneler; 0 ya da 1 yerine yazılmış O, l ya da I, önde `0x` ya da sonda `h` da olabilir); başka bir kelime (`; start of the table`, `; start 2nd loop`) ya da ardından kelimeler gelen bir ya da iki basamaklı bir sayı (`; start 2 loops`) onu yorum olarak bırakır.

## Assembler nasıl çalışıyor

Assembler, Intel mnemonic sözdizimini okur ve tek bir düz byte imajı üretir. Label'lar, encoding geçişi hiçbir adres kaymayana kadar (en fazla sekiz kez) tekrarlanarak çözülür. Böylece bir komutu kısaltan ileri referans yanlış bir offset üretmez, doğru değere oturur.

Directive'ler: `ORG`, `EQU`, `DB`, `DW`, `END` ve `INCLUDE PATCALLS.INC`. `DB` ve `DW` sayı, ifade ve string alır; `?` 0 bırakılan bir byte ya da word, `sayı DUP (liste)` de tekrar demektir ve iç içe yazılabilir. İfadelerde `OFFSET`, konum sayacı `$` ve label'lar ile sabitler üzerinde aritmetik kullanılabilir; operandlarda `BYTE PTR` ve `WORD PTR` kullanılabilir.

Adresleme modları: register, immediate, doğrudan `[disp16]`, register indirect, based, indexed ve based artı indexed. Hepsine isteğe bağlı olarak bir segment override ve bir boyut niteleyicisi eklenebilir. `[BX+SI+2]` şöyle de yazılabilir: `[BX][SI+2]`, `TABLE[BX][SI]`, `[BX]+2`, override için `[ES:BX]`. Parçalar toplanır.

Assembler tahmin yürütmez: okuyamadığı bir satır, ne yazılması gerektiğini söyleyen bir hata verir. v5'ten önce assemble edilen bir program aynı byte'ları verir; yalnız o byte'lar satırın söylediğini yapmıyorsa değişir, bu durumlar changelog'da listeleniyor. 294 satır biçiminin byte'ları bağımsız bir assembler olan NASM'ın çıktısıyla karşılaştırılıyor (`tests/assembler.test.js`).

`INCLUDE PATCALLS.INC` port adreslerini ve INT 28H fonksiyon numaralarını sabit olarak tanımlar; böylece programda `OUT 90H, AL` yerine `OUT UPORT1, AL` yazılabilir. Bu dosya assembler'ın içine gömülüdür, diskten okunmaz. İsimler bu satır olmadan da tanımlıdır; satır kabul edilir ama bir şey yapmaz. Başka herhangi bir `INCLUDE` hata verir.

Program yazmadan önce bilmekte fayda var:

- Program 0080:ORG adresine yüklenir. Assemble'dan sonra CS, DS, SS ve ES 0080, SP FFF0, IP de ilk komutun ORG'udur (`ORG` yoksa 0100H). Byte'ları segmentin sonu olan FFFF'i aşacak bir satır hata verir; FFFF'i aşan bir `ORG` da öyle (`ORG 10000H` programı eskiden 0000'a koyardı). Kartta SS ve SP farklıydı; bkz. [Kart notları](#kart-notları).
- Yalın bir label, adresini immediate olarak verir: `MOV AX,TABLE` TABLE'ın adresini yükler. Belleği okumak için `[TABLE]` yazın; `LEA SI,[TABLE]` doğrudur, `LEA SI,TABLE` hata verir.
- Boyutunu belirleyen bir şey taşımayan bellek operandı word sayılır: `MOV [BX],5`, `C7 07 05 00` olarak assemble edilir; `INC [BX]`, `MUL [SI]` ve `SHL [BX],1` de word biçimini kullanır. Byte biçimi için `BYTE PTR` yazın.
- Sayılar ondalık (`100`), `H` son ekli ve rakamla başlayan hex (`0FFH`), en az dört haneli ve `B` son ekli binary (`0101B`, `10110110B`), `O` ya da `Q` son ekli octal ya da tırnak içinde bir karakter (`'A'`; word için `'AB'`) olabilir. Eski dosyalar aynı byte'ları versin diye bazı biçimler hep okundukları değeri korur: başında `0` olup devamında rakam gelen bir sayı hex'tir (`0100`, `100H` demektir), `H` eki olmayan hex rakamları da hex'tir (`3F`, `1B`, `FF`). Binary sayının dört hane istemesi bundandır: `11B`, `11BH` okunur; `0011B` yazın. `$`, `DW $` gibi ifadelerin içinde çalışır ama jump hedefi olarak çalışmaz: `JMP $` yerine `HERE: JMP HERE` yazın.
- İfadelerde JavaScript'in operatörleri `+ - * / % & | ^ ~ << >> >>> **`, önceden olduğu gibi JavaScript'in öncelik sırasıyla çalışır. `/` JavaScript gibi böler ve sonuç en sonda aşağı yuvarlanır: `7/2` 3'tür ama `7/2*2` 7'dir. MASM operatörleri `MOD`, `SHL`, `SHR`, `AND`, `OR`, `XOR`, `NOT`, `HIGH` ve `LOW` MASM'ın öncelik sırasıyla çalışır: `1 SHL 2 + 1` 5, `1 << 2 + 1` ise 8'dir. `SEG` ve karşılaştırma operatörleri desteklenmez.
- Değerler önceden olduğu gibi 16 bittir ve taşınca başa sarar: `-1`, `FFFFH`'tir; `MOV AX,70000` da `1170H` yükler. Bir byte, 16 bitlik biçiminde alt byte'ın üstü `00` ya da `FF` olan değeri alır: `255`, `-1`, `0FFFFH` ve `NOT 80H` sığar; `MOV AL,300`, `DB 300` ve `INT 300` ise hata verir. Bunlar eskiden hata vermeden yalnız alt byte'ı tutuyordu.
- Tanımlı olmayan bir isim hata verir (`Unknown name DELAY`); `FF` gibi yalnız hex rakamlarından oluşan bir isim ise her zamanki gibi hex okunur. Adresinin kastedilemeyeceği bir yerde kullanılan yalın label, ne yazılacağını söyleyen bir hata verir: `COLOR DB` ile tanımlanmış bir değişken için `MOV AL,COLOR` (`[COLOR]` yazın), `ADD COUNT,1` ya da `CMP COUNT,0` (`BYTE PTR [COUNT]` yazın). Bunlar eskiden adresin alt byte'ını yüklüyor ya da `[BX+SI]`'daki word üzerinde çalışıyordu.
- Her komut operandlarını denetler: sayısını (`ADD AX,BX,CX` hata verir), boyutlarını (`ADD AL,BX`, `MOV AL,WORD PTR [BX]`), `ADD`, `CMP`, `TEST` gibi komutlarda ilk operandın register ya da bellek olmasını (`ADD 5,6`), adresteki register'ları (`[BX+BP]` ve `[SI+DI]` hata verir), shift sayısını (1, `CL` ya da bir sayı) ve `IN` ile `OUT`'un register'ını (`AL` ya da `AX`; port 255'e kadar bir sayı ya da `DX`).
- Önceden olduğu gibi bir label iki kez tanımlanabilir: jump, kendinden önceki en yakın tanıma gider. Adı bir `PATCALLS.INC` sabitiyle aynı olan bir label (`EXIT:` gibi) bütün programda o sabitin yerini alır.
- `SHL AL,4` gibi 1'den farklı bir sayıyla shift ve rotate, sayıyı bir byte olarak taşıyan 80186 biçimine (`C0`/`C1`); `IMUL BX,CX,10` ve `IMUL BX,10` (yani `IMUL BX,BX,10`) de 80186 biçimlerine (`69`/`6B`) assemble edilir. Setin 80286'sı bunları çalıştırır. Sabitsiz `IMUL BX,CX` bir 80386 komutudur ve hata verir.
- Koşullu jump'lar, `JCXZ` ve `LOOP` ailesi yalnızca short'tur; menzil dışındaki bir hedef hata verir (`Branch too far`). `JMP` short ya da near biçimini kendisi seçer, `CALL` near'dır.

## Simülatör nasıl çalışıyor

CPU modeli, 1 MB'lık bellek imajı ve tam register kümesiyle 8086 real mode'dur. FLAGS, aritmetik komutlardaki AF ve OF dahil doğru hesaplanır. Setin 80286'sının 8086'dan ayrıldığı üç yerde 80286'yı izler: shift ve rotate sayacının alt 5 bitini kullanır, `PUSH SP` SP'nin push'tan önceki değerini yığına koyar, `POPF` ve `IRET` de FLAGS'in 12-15. bitlerini 0'da tutar. String komutları `REP`, `REPE`, `REPZ`, `REPNE` ve `REPNZ` ön ekleriyle çalışır. IF set iken interrupt'lar modellenen denetleyiciden alınır.

Geri çalıştırma yaklaşık değil, birebir. Motor her Step'ten önce register'ları, port dizisini, çevre birimlerinin durumunu ve interrupt durumunu bir snapshot'a alır, bellek geri alma günlüğünü de o snapshot'a bağlar. Günlük, bir önceki snapshot'tan bu yana yazılan her adres için ilk yazımdan önce orada duran byte'ı tutar; adres başına tek kayıt vardır. Bir adımı geri almak, bu günlüğü geri oynatmak demektir. İleri adım da aynı mekanizmayı ters yönde kullanır, bu yüzden bellek iki yönde de byte byte geri yüklenir. Geçmiş 500 adım tutar; yeni adımlar eklendikçe en eskileri silinir.

Geçmiş, Step ile çalışan her komut için ve her Run için bir kez kaydedilir. Run hangi hızda olursa olsun kendi komutları için ne geçmiş ne de trace kaydeder: Run'dan sonra `← Back`, Run'ın başladığı yere döner; en az bir komut çalıştıran bir Run, `Fwd →` ile yeniden yapılabilecek adımları da siler. Klavye kuyruğu geri sarılmaz.

### Model ve basitleştirmeler

Simülatör her komutun ne yaptığını modeller, bunu yapan donanımı değil. Bundan çıkanlar:

- **Prefetch kuyruğu ve bus yok.** Her komut çalışırken bellekten okunur. 80286 sonraki byte'ları önceden bir kuyruğa alır; bu yüzden hemen arkasındaki byte'ları değiştiren bir komut kartta farklı çalışabilir, çünkü orada kuyrukta eski byte'lar olabilir.
- **Cycle ve Time modelin yanında sayılır.** `core/cpu/timing.js` her komutun veri sayfasındaki clock sayısını toplar; wait state yoktur ve komut önceden getirilmiş sayılır. Gerçek programlar ortalama yaklaşık %5 daha uzun sürer (bkz. [Debug paneli](#debug-paneli)).
- **MUART timer'ı komut sayar.** Timer 1 zamanı değil çalışan komutları sayar; bu yüzden Max'ın altında timer programları yavaştır.
- **INT 28H'yi simülatör yapar.** PAT monitörünün kodu bellekte yoktur: her çağrının yaptığını simülatör yapar. Bir çağrının süresi `INT` ve `IRET` olarak sayılır (geri dönmeyen `EXIT` yalnız `INT` olarak), `WT1MS`, `WTNMS` ve `TONE`'un beklemesi eklenir.
- **Interrupt komuttan önce, aynı Step'te alınır.** Bekleyen bir istek varken IF set ve vektörü boş değilse Step handler'a girer ve ilk komutunu çalıştırır. Current instruction o komutu gösterir.
- **Vektörü olmayan `HLT` durur.** IF set ve timer 1 açıkken `HLT`, timer'ın isteğini yalnızca `INT 25H` vektörü yazılmışsa bekler; yoksa çalışma orada durur. Kart isteği alır ve vektörde ne varsa oraya atlar; vektör boşsa 0000:0000'a.
- **Panel yalnız bakar.** Kartlar, adımın byte'ları ve bir Step'in yazdığını söyleyen satır durumu yalnızca okur; programın yaptığı hiçbir şeyi değiştirmez. Tek istisna Keypad kartı: tuşları `GETIN`'in okuduğu kuyruğa gider.

### Desteklenen komutlar

Uygulanmış olanlar:

- Veri taşıma: `MOV`, register'lar arasında `XCHG`, `PUSH`, `POP`, `PUSHA`, `POPA`, `PUSHF`, `POPF`, `LEA`, `IN`, `OUT`, `XLAT`, `CBW`, `CWD`, `LAHF`, `SAHF` ve segment register'lar için `PUSH` ile `POP`. `PUSHA` ve `POPA` 80186 ile gelen komutlardır; setin 80286 CPU kartı bunları çalıştırır.
- Aritmetik: `ADD`, `SUB`, `ADC`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `MUL`, tek operandlı ve sabitli (`IMUL BX,CX,10`, bir 80186 biçimi) `IMUL`, `DIV`, `IDIV` ve BCD ile ASCII düzeltme komutları `DAA`, `DAS`, `AAA`, `AAS`, `AAM`, `AAD`.
- Mantık, shift ve rotate: `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`, `SAL`, `SHR`, `SAR`, `ROL`, `ROR`, `RCL`, `RCR`; kaydırma sayısı 1, `CL` ya da bir sayı olur (1'den farklı bir sayı 80186 biçimidir). Simülatör, 80286 gibi sayının alttaki 5 bitini kullanır.
- String komutları: `MOVSB`, `MOVSW`, `STOSB`, `STOSW`, `LODSB`, `LODSW`, `CMPSB`, `CMPSW`, `SCASB` ve `SCASW`, tekrar ön ekleriyle birlikte. `MOVS BYTE PTR [DI],[SI]` gibi operandlı biçimler kabul edilmez.
- Near control flow: bir label'a `JMP` ve `CALL`, koşullu jump'lar, `JCXZ`, `LOOP`, `LOOPE`, `LOOPZ`, `LOOPNE`, `LOOPNZ`, `RET`, `RET n`, `INT`, `IRET`. 28H dışındaki her n için `INT n`, vektör kuruluysa interrupt vektör tablosu üzerinden atlar, kurulu değilse bir şey yapmaz.
- Flag control: `CLC`, `STC`, `CMC`, `CLD`, `STD`, `CLI`, `STI`.
- Ön ekler: `CS:`, `DS:`, `ES:` ve `SS:` segment override'ları.
- Ayrıca `NOP` ve `HLT`.

Uygulanmamış olanlar:

- Far `CALL`, far `JMP` ve far `RET`.
- Register ya da bellek üzerinden dolaylı `JMP` ve `CALL`, `JMP SHORT` ve bellek operandlı `XCHG`. CPU modeli dolaylı `JMP` ve `CALL`'u çalıştırabilir, ama assembler bunları reddeder.
- `LDS`, `LES`, `INTO`, `LOCK`, `WAIT`, `ESC` ve `XLATB`, `JPE`, `JPO` takma adları (`XLAT`, `JP` ve `JNP` çalışır).
- `PUSHA`, `POPA`, sayıyla shift ve sabitli `IMUL` dışındaki 80186 ve 80286 eklemeleri, örneğin `ENTER`, `LEAVE`, `BOUND` ve immediate ile `PUSH`. Sabitsiz `IMUL BX,CX`, çünkü bir 80386 komutudur.
- Protected mode.
- FPU.

### PAT monitör çağrıları (INT 28H)

`INT 28H` çağrısını (`USER` 40'a, yani 28H'ye eşit olduğu için `INT USER` diye de yazılır) simülatör doğrudan kendisi karşılar; fonksiyon numarası AH'dedir. `INCLUDE PATCALLS.INC` satırına `Cmd+tık` ya da `Ctrl+tık` bütün adları PATCALLS.INC (built-in) sekmesinde gösterir.

| AH | İsim | Simülatörde |
|---|---|---|
| 00H, 01H | `READ`, `READLN` | Kabul edilir, bir şey yapmaz |
| 02H, 03H | `WRITE`, `WRITLN` | DS:DI'daki CX byte'ı (en fazla 256) PAT Display'e yazar. BL'deki cihaz dikkate alınmaz |
| 04H | `EXIT` | Programı durdurur |
| 05H–0BH | `PERR`, `AHEXTO`, `ADECTO`, `TOAHEX`, `TOADEC`, `RDCHAR`, `RDBYTE` | Uygulanmadı. Adım `unhandled` bildirir ve çalışma sürer |
| 0CH | `WRCHAR` | AL'yi karakter olarak PAT Display'e yazar |
| 0DH | `WRBYTE` | AL'yi iki hex basamak olarak PAT Display'e yazar |
| 0EH | `GETIN` | Klavye kuyruğundaki sıradaki tuşu AL'ye koyar, kuyruk boşsa FFH |
| 0FH | `WT1MS` | Run sırasında 1 ms bekler |
| 10H | `WTNMS` | Run sırasında gerçek zamanla BX ms bekler |
| 11H | `CRLF` | Yeni satır |
| 12H | `CLRSCR` | PAT Display'i temizler |
| 13H, 14H | `LEDON`, `LEDOFF` | Kabul edilir, bir şey yapmaz |
| 15H | `TONE` | Yalnızca simülatörde. BX Hz çalar (BX = 0 susturur) ve Run sırasında programı CX ms bekletir |
| 16H | `NOTOFF` | Yalnızca simülatörde. Sesi durdurur |

## Portlar ve çevre birimleri

Intel 8256 MUART, 0x80 ile 0x9E arasındaki portlarda modellenmiştir. Interrupt denetleyicisi bunun altında, 0x40 ve 0x42 adreslerinde.

| Port | Sembol | Erişim | İşlev |
|---|---|---|---|
| 0x40 | `PIC0` | W | Interrupt denetleyicisi komutu. 0x20 yazmak bekleyen bütün istekleri temizler. |
| 0x42 | `PIC1` | W | Interrupt denetleyicisi maskesi. Saklanır ama model maskeyi uygulamaz. |
| 0x80 | `UCRREG1` | W | Control register 1. Timer saat seçimini de tutar; bu değer saklanır ama modelde etkisi yoktur. |
| 0x82 | `UCRREG2` | W | Control register 2. |
| 0x84 | `UCRREG3` | W | Control register 3. |
| 0x86 | `UMODEREG` | R/W | Port 2 modu. 0x00 ADC girişi, 0x03 DAC çıkışı. |
| 0x88 | `UPORT1CTL` | R/W | Port 1 yönü, hat başına bir bit. 1 o hattı çıkış yapar. |
| 0x8A | `UIRQEN` | W | IRQ izni. Bit 0 timer 1'i açar. |
| 0x8C | `UIRQADR` | R | IRQ onayı. Okumak bekleyen bütün istekleri temizler ve 0x00 döndürür. |
| 0x90 | `UPORT1` | R/W | Port 1 verisi. Bit haritası aşağıda. |
| 0x92 | `UPORT2` | R/W | Port 2 verisi. Yazınca DAC değeri, okuyunca ADC sonucu. |
| 0x94 | `UTIMER1` | W | Timer 1 sayısı. `UIRQEN` bit 0 set iken bir kez geri sayar; sıfırda durur ve yeniden yazılana kadar öyle kalır. |
| 0x9E | `USTATUS` | R | Durum register'ı. Modellenmedi: okuma, oraya en son ne yazıldıysa onu döndürür. |

`PATCALLS.INC` ayrıca 0x8E adresinde `URCVBUF`'ı ve 0x96, 0x98, 0x9A, 0x9C adreslerinde `UTIMER2`'den `UTIMER5`'e kadar olanları tanımlar. Assembler bu isimleri kabul eder ve bunlara yapılan yazmalar port dizisine kaydedilir, ama modelde bunlara tepki veren bir şey yoktur.

Settings'in Ports sekmesi bu register'lardan `UCRREG1`'den `USTATUS`'a kadar on tanesini gösterir. Read Current değerleri simülatörden okur, Write da sizin girdiğiniz değerleri simülatöre geri yazar. Sekme yalnızca simülatörü değiştirir; kart bağlıyken bunu söyleyen bir not gösterir.

![workbench86'nın MUART Port Settings penceresi. Simülatörün on MUART register'ı, 80H'deki UCRREG1'den 9EH'deki USTATUS'a kadar, isimleri ve port adresleriyle listelenmiş, her birinin yanında düzenlenebilir bir byte değeri var. hw-led-all-on.asm'nin kurulum satırları çalıştıktan sonra UCRREG1-UCRREG3, UMODEREG, UPORT1CTL ve UPORT2 FF, diğerleri 00 gösteriyor. Altta Read Current ve Write düğmeleri var. Settings'in Ports sekmesi yalnızca simülatörü değiştirir, kart bağlıyken bunu söyler.](docs/screenshots/hardware.png)

### Port 1 bit atamaları

| Bit | İsim | Süren taraf | İşlev |
|---|---|---|---|
| 0 | `EN` | program | DAC enable, active low. Model bu bite bakmaz; DAC yolunu bunun yerine 0x86'daki mode register'ı açar. |
| 1 | `WR` | program | ADC başlatma. 1'den 0'a geçiş bir dönüşüm başlatır. |
| 2 | `BSY` | model | ADC meşgul. Dönüşüm başladıktan sonra port 1'in üç okuması boyunca low, sonra high okunur. |
| 3 | `RD` | program | ADC okuma izni, active low. Bu bit low iken port 2 dönüştürülmüş değeri verir. |
| 4 | `DSC` | model | Optik disk encoder darbesi. DAC değeri 10'un üstündeyken port 1 okundukça değişir, DAC değeri büyüdükçe daha sık; böylece program motor turlarını sayabilir. Zamana değil, okumalara bağlıdır. |
| 5 | `PZO` | program | Piezo buzzer. Biti set etmek sabit 1 kHz'lik bir ses başlatır, temizlemek sesi durdurur. |
| 6 | `UTX` | program | Ultrasonik verici tetiği. |
| 7 | `URX` | model | Ultrasonik alıcı. Yalnızca verici açıkken ve menzilde bir nesne varken low okunur, diğer durumlarda high. Modelde menzile hiçbir zaman nesne girmez. |

Okurken hangi tarafın geçerli olacağına 0x88'deki yön register'ı karar verir: çıkış olarak işaretli bitler çıkış latch'inden, geri kalanlar modelden okunur.

### Interrupt'lar

| Kaynak | INT | Vektör adresi |
|---|---|---|
| Harici IR0 | 20H | 0000:0080H |
| Harici IR1 | 21H | 0000:0084H |
| Timer 1 sıfırda, IR2 | 25H | 0000:0094H |
| PAT monitör çağrısı | 28H | 0000:00A0H |

Vektörü hâlâ boş (0000:0000) olan bir istek alınmaz, bekletilir. Kart böyle yapmaz: işlemcisi isteği alır ve vektörde ne varsa oraya atlar. Burada handler sonradan kurulursa bekleyen istek yine karşılanır; handler'ı olmayan bir istek de handler'ı olan daha düşük numaralı bir isteğin önünü tıkamaz. Böyle bir isteği bekleyecek bir `HLT` çalışmayı durdurur (bkz. [Model ve basitleştirmeler](#model-ve-basitleştirmeler)).

Simülatörde istek üreten tek kaynak timer 1'dir. IR0 ve IR1 tabloda vektörleriyle birlikte yer alıyor ama hiç tetiklenmiyor; INT 28H'yi de simülatör, vektörünü okumadan kendisi karşılıyor. `examples/assignments/pa26-irq2-counter.asm`, harici bir IR2 için INT 22H vektörünü (0000:0088) kurar; simülatör bu isteği de hiç tetiklemez.

### Modellenen çevre birimleri

LED'ler, port 1 ve port 2'de sürülen bit desenleridir; LEDs kartı bunları çizer. DC motor, mode register'ı 0x03 iken port 2'ye yazılan DAC değerini alır, encoder'ı da `DSC` hattında darbe üretir. ADC, 0x00 modunda potansiyometre okumasını port 2'den döndürür. Girişleri değiştirecek bir kontrol build 15'ten beri yok, bu yüzden sabit kalırlar: potansiyometreden hep 80H okunur, ultrasonik çiftin önüne hiçbir şey girmez, önü kapanınca ADC okumasını zayıflatacak olan optik bağlantının önü de hiç kapanmaz.

Piezo bir WebAudio osilatörünü sürer; ses, sayfada herhangi bir yere bir kez tıkladıktan sonra gerçekten duyulur. `PZO`'yu set etmek sabit 1 kHz'lik bir ses çalar. Kartta sesin perdesi, `PZO`'nun ses frekansında açılıp kapatılmasından gelir; simülatör bunu yeniden üretmez, bu yüzden `examples/scripts/` klasöründeki iki şarkı ve org ödevi (pa24) burada doğru duyulmaz. `AH=TONE` ile `INT 28H` BX Hz çalar ve Run sırasında programı CX ms bekletir; ses `NOTOFF`'a, BX=0 ile `TONE`'a, Reset'e, yeni bir Assemble'a, Import'a, Back'e ya da Fwd'ye kadar sürer. `TONE` ve `NOTOFF` yalnızca simülatörde var: PAT monitöründe bu çağrılar yok, bu yüzden kartta piezo `UPORT1` üzerinden açılıp kapatılır.

Timer 1 zamana göre değil, çalışan her 50 komutta bir azalır ve sıfıra inince IR2'yi tetikler. Sayfada basılan tuşlar bir kuyruğa girer, Keypad kartının tuşları da aynı kuyruğa yazar; `AH=GETIN` ile `INT 28H` tuşları bu kuyruktan alır. Sayfada basılan her tuş için, saat listesinde de, tek kural geçerli: yazdırılabilir bir ASCII karakteri (20H–7EH) kendi koduyla, Enter 0DH olarak girer. Başka hiçbir şey girmez: kontrol karakteri yok, DEL (7FH) yok, ASCII dışında harf yok (`ı`, `ş`, `é`, `€`: program başka bir byte okurdu; `ı` 31H, yani 1 rakamı veriyordu), Ctrl ya da Cmd basılıyken yazılan hiçbir şey yok (Ctrl+Enter Assemble'dır; Windows'un Ctrl ile Alt diye bildirdiği AltGr kendi karakterini yazar, Türkçe klavyede `@` gibi), Alt+Enter (Mac'te Option+Enter) yok, ve odak editörde, bir yazı kutusunda ya da hız listesindeyken, ya da bir menü veya pencere açıkken hiçbir şey yok: tuş onlarındır. `?` çalışan bir program yokken klavye kısayolları listesini açar; program çalışırken 3FH olarak girer. Odaktaki bir düğmede, bağlantıda ya da dosya ağacının bir satırında Enter ya da Space yalnız ona basar; saat listesinde Space yalnız listeyi açar (harfleri ve Enter girer). Run'a fareyle basınca odak sayfada kalır ve sonra yazılan tuşlar programa gider. `GETIN` kuyruk boşken FFH döndürür. Kartın kendi tuş takımının hangi kodları verdiği henüz kaydedilmedi.

Çevre birimlerinin durumu LEDs kartı, I/O Log ve zaman şeridi, PAT Display kartı ve Settings'in Ports sekmesi üzerinden okunur. Motor, encoder ve algılayıcılar çizilmez, girişlerin de kontrolü yoktur. Kartta monitör `EXIT`'te MUART portlarını sıfırlar, bu yüzden program bitince LED'ler söner; simülatör portları olduğu gibi bıraktığı için LEDs kartı son deseni göstermeye devam eder.

## Donanım köprüsü

Köprü, assemble edilmiş byte'ları WebSerial üzerinden karta gönderir ve programı orada başlatır. Seri port ayarları 9600 baud, 8 veri biti, parity yok, 2 stop biti.

Üst çubuktaki Device düğmesine basın ve tarayıcının kendi port seçicisinden çeviricinin portunu seçin. Bağlanınca düğmenin adı Disconnect olur, durum çubuğunun solundaki nokta yeşile döner, durum çubuğunda `Board connected (9600 8N2)` yazar, editörün altında terminal açılır ve PAT RESET'e basmanızı ister. Port açılırken DTR ve RTS 100 ms boyunca düşürülüp yeniden yükseltilir; bu, kartı resetlemez. Karttaki PAT RESET'e basın ve terminalde `PAT:` görünmesini bekleyin.

Kart bağlıyken debug paneli kilitlenir ve panelin üstünde bunu söyleyen bir şerit çıkar. Program kartın kendi işlemcisinde çalışır ve hattan register ya da bellek durumu geri gelmez; bu yüzden panel kartta olanı gösteremez. Step, Back, Fwd, Run, Reset ve hız menüsü kapanır, çalışan bir simülasyon varsa piezosuyla birlikte durur; Settings'teki Ports sekmesi de MUART register'larının yerine, yalnız simülatörü değiştirdiğini söyleyen bir not gösterir. Durum çubuğundaki etiket BOARD gösterir; yükleme sırasında UPLOADING, `G`'den sonra da kart `PAT:`'a dönene kadar BOARD RUNNING olur. Editör, Assemble ve Explorer çalışmaya devam eder. Simülatörü yeniden kullanmak için Disconnect'e ya da Simulate anyway'e basın. Simulate anyway bağlantıyı kesmez ve kartla ilgili bir iş sürerken çalışmaz; bir sonraki Upload da paneli yeniden kilitler. Önce simülatörde debug edin, sonra yükleyin.

![Karta bağlı workbench86. Üst çubukta BOARD durumu, yeşil nokta ve Disconnect düğmesi var. Soluk debug panelinin üstündeki şerit programın kartta çalıştığını söylüyor ve Simulate anyway seçeneğini veriyor, adım ve çalıştırma düğmeleri pasif. Editörün altındaki terminalde PAT RESET'ten sonra kartın PAT: istemi görünüyor.](docs/screenshots/board-mode.png)

Upload and Run önce editördeki kodu assemble eder, sonra gönderir; böylece karta, Step ya da Run'ın o arada değiştirdiği bellek değil, ekrandaki kod gider. Açık sekme `.asm` değilse, kod assemble olmuyorsa ya da gönderilecek bir şey yoksa karta hiçbir şey gitmez. Her yüklemeden önce karttaki PAT RESET'e basın: döngüyle biten bir programdan sonra ekranda eski bir `PAT:` olsa bile kart o programı çalıştırmaya devam eder.

Sayfa önce CR LF gönderir ve `PAT:` bekler. İstem gelmezse başka hiçbir şey göndermez. İstem gelirse byte'ları monitörün `C` komutuyla tek tek yerleştirir, her byte'tan sonra monitörün istemini bekler ve bellek düzenleme kipinden `ESC` ardından `CR` ile çıkar. Birden fazla `ORG` içeren bir programın her bitişik bloğu ayrı yerleştirilir; böylece birbirinden uzak iki başlangıç adresi arasındaki sıfır dolgusu hiç gönderilmez. İlkinden sonraki her bloktan önce 200 ms beklenir. Upload and Run'ın gönderdiği `C` ve `G` komutları da, terminaldeki G ve T düğmelerinin gönderdikleri de 0080 segmentini içerir, örneğin `C 0080:0500`. En sonda `G 0080:` ve ardından ilk komutun ORG'u gönderilerek program başlatılır ve sayfa `PAT:` için 8 saniye bekler. Üç sonuç olabilir:

- `=== SUCCESS ===`: program monitöre döndü (normalde EXIT ile) ve kart yeniden `PAT:`'ta.
- `--- Program is running on the board. Press PAT RESET before the next upload.`: 8 saniye içinde istem gelmedi; döngüyle biten bir programda beklenen budur. Sonradan bir `PAT:` gelene kadar etiket BOARD RUNNING gösterir, `PAT:` gelince terminal `[OK] Board is back at PAT:` yazar.
- `=== FAILED: the board reported ERROR ... ===`: monitör `G`'den sonra bir `ERROR` satırı yazdı, örneğin `ERROR 30` ve bir register dökümü.

Kart yüklemenin ortasında bellek düzenleme kipinden çıkarsa (örneğin PAT RESET'e basıldığı için) yükleme `G` göndermeden durur. Cevap gelmeyen byte'lar byte akışında `[!]` ile işaretlenir, sonunda da kaç tane olduğu yazılır.

![pa02-add-bytes.asm için Upload and Run'dan sonra workbench86. Editörün altındaki terminalde yüklemenin sonu görünüyor: PAT: istemi, karta giden G 0080:0100 komutu ve yankısı, ardından === SUCCESS ===. Durum çubuğu da programın bittiğini ve kartın PAT istemine döndüğünü yazıyor.](docs/screenshots/upload.png)

Bu iki ekran görüntüsünün kart tarafı PAT monitörünün bir modelinden geliyor; gerçek bir kartın yankısı biraz farklı görünebilir.

Seri hattı aynı anda yalnızca bir iş kullanabilir. Yükleme sürerken Upload düğmesi önce `Uploading n/N`, sonra `Waiting for PAT:` gösterir ve basılamaz; ikinci bir Upload, G, T, Send ve Simulate anyway reddedilir. Disconnect her zaman kullanılabilir ve işi hemen durdurur. Bir iş sürerken sayfadan çıkmak isterseniz sayfa önce onay ister.

Sayfanın fark edebildiği her hatanın kısa bir kodu var: terminalde `[Error U01] ...`, durum çubuğunda `Error U01: ...` olarak görünür. C01–C07 bağlantı hataları, U01–U06 ve U09 yükleme hataları, A01–A03 daha hiçbir şey gönderilmeden reddedilen yüklemeler, B01 de karttan gelen bir `ERROR` satırıdır. W01 bir seri hat hatasını (Break, Framing, Parity ya da Overrun) bildirir ve sayfa bundan sonra da okumaya devam eder; W02 ise cevap gelmeyen byte'ları bildirir. Bağlantı koparsa sayfa C04 ile bağlantıyı kapatır. C07, Windows'un Prolific PL2303 çipli bir çeviriciyi açamadığını söyler; sebebi çoğunlukla sürücünün çipi reddetmesidir. W03 bundan önce gelir: Windows'ta Device ile seçilen port Prolific çipli bir çeviriciyse sayfa, bu çipin taklitlerinin Prolific'in yeni sürücüsüyle açılmadığını bir kez söyler, sonra portu yine de açar; çünkü orijinal bir çip ya da eski sürücüsü kurulu bir çevirici çalışır. Her kodun anlamı ve ne yapılacağı Türkçe olarak [laboratuvar notunda](docs/lab-hizli-kullanim.md#hata-kodları), İngilizce olarak [donanım rehberinde](docs/hardware-guide.md#error-codes) anlatılıyor.

### Seri terminal

Editörün altındaki terminal kart bağlanınca açılır, Disconnect'te kapanır. Yukarıdaki kodların her biri de onu açar; yalnız U05 açmaz, çünkü Disconnect'e siz basmışsınızdır, A02 de onun yerine Problems'i, yüklemeyi durduran hataların listesini açar. Durum çubuğunun solunda, kart noktasının yanındaki terminal düğmesi onu istediğiniz an açıp kapatır; kapalıyken de kayıt tutulur. Terminal paneli Problems ile paylaşır. Bağlanmak, A02 dışındaki her kodlu mesaj ve Upload and Run terminali öne getirir. Önde Problems varsa terminal düğmesi paneli gizlemez, terminali öne getirir; Disconnect de Problems'i açık bırakır. Problems öndeyken de terminal her şeyi alır, yeni metin gelince sekmesinde bir nokta belirir. Sayfanın gönderdiği komutlar `TX:` ile, sizin yazdıklarınız `>` ile başlayan satırlarda, kartın cevaplarıyla aynı akışta görünür. Yazdırılamayan byte'lar köşeli parantez içinde gösterilir; form feed `[FF]`, ESC `[1B]` olarak çıkar. Giriş kutusuna yazdığınız, `Enter`'a ya da Send'e basınca sonuna CR LF eklenerek gönderilir. G ve T, `G 0080:` ve `T 0080:` komutlarını son yüklemenin giriş ORG'uyla (henüz yükleme yapılmadıysa son assemble edilen programın ORG'uyla) gönderir, sonra `PAT:` için sırasıyla 8 ve 5 saniyeye kadar bekler. Copy kaydı panoya kopyalar ve başına build sürümünü, tarayıcıyı, son kodu ve son yüklemeyi yazan tek bir satır ekler. Terminal yaklaşık son 6000–8000 karakteri tutar.

### Intel HEX yolu ve test rutinleri

Laboratuvardaki kartlarda birbiriyle uyumsuz iki ROM monitör sürümü var; bu yüzden `L` komutunu kabul eden sürümler için ikinci bir yükleme yolu da bulunuyor. Bu yol `L`, `/t1`, en fazla 32 byte'lık Intel HEX kayıtları ve `G 0100` gönderir. Upload and Run bu yolu hiç kullanmaz. Bu yolun düğmesi yoktur, tarayıcının geliştirici konsolundan çağrılır, `ORG 0100H` varsayar ve kartta denendiğine dair bir kayıt yoktur ([donanım rehberi, bölüm 5](docs/hardware-guide.md#5-the-two-upload-paths-and-how-to-choose)). LED ve display test rutinleri (`testLedAll()`, `probeDisplay()`'den `probeDisplay4()`'e kadar olanlar ve diğerleri) de yalnızca konsoldan çalışır ([bölüm 7](docs/hardware-guide.md#7-verifying-the-link-with-the-probes)). Portları tek tek karta aktaran canlı bir köprü yok: bir programın `IN` ve `OUT` komutları karta ancak yüklenen programın parçası olarak ulaşır.

### Kart notları

Aşağıdakiler Nisan 2026'da gerçek bir kartla yapılan laboratuvar oturumlarında görüldü; ayrıntıları donanım rehberinin 6., 7. ve 9. bölümlerinde:

- Kartta CS ve DS 0080'di, ama SS 0F80, SP de 0800'dü. Simülatör SS'yi 0080'e, SP'yi FFF0'a ayarlar, bu yüzden stack farklı davranabilir. Stack'e dayanan bir program SS ve SP'yi kendisi ayarlamalı.
- Monitör EXIT'te MUART portlarını sıfırlar, bu yüzden program çıkınca LED'ler söner. LED'leri yanık tutması gereken bir program döngüyle biter ve PAT RESET ile durdurulur.
- Kart bilgisayara bağlıyken `INT 28H` `WRCHAR` metni 7 segment display'e değil, seri terminale gider.
- `INT 28H` register'ları, özellikle DX'i bozabilir. Gerekenleri çağrıdan önce saklayın.
- Keypad ve display denetleyicisinin adresi hâlâ bilinmiyor; dört display test rutininden hiçbiri doğrulanmadı.

Tüm prosedür [docs/hardware-guide.md](docs/hardware-guide.md) dosyasında: gereken çevirici, secure context koşulu, bağlanma sırası, her monitör komutunun ne yaptığı, terminal düğmeleri, kart modu, yükleme adresleri, hat testleri, hata kodları ve bir sorun giderme tablosu. Kart cevap vermediğinde oraya bakın. Rehber İngilizce. Laboratuvar için tek sayfalık Türkçe hızlı kullanım notu [docs/lab-hizli-kullanim.md](docs/lab-hizli-kullanim.md) dosyasındadır.

Yükleme yalnızca Chromium ailesi tarayıcılarda çalışır. Firefox ve Safari geri kalan her şeyi çalıştırır.

## Transpiler

Transpiler küçük C, C++, Python, Java ve Go parçacıklarını assembly'ye çevirir; böylece öğrenci aynı döngüyü iki biçimde de görebilir. Örnekler Explorer'da, `languages` altında. `.c`, `.cpp`, `.py`, `.java` veya `.go` sekmesinde Assemble düğmesinin üstünde Translate to ASM yazar, `Ctrl+Enter` da aynı işi yapar. Sonuç `generated/<isim>.asm` dosyasına yazılır, kendi sekmesinde açılır ve assemble edilir. İkinci çeviri bu dosyanın yerine geçer. Bu adda sizin bir dosyanız, klasörün bir dosyası ya da bir örnek varsa sonuç `<isim>-2.asm` olur; yani `blink.c`'yi çevirmek kendi yazdığınız `blink.asm`'nin üstüne yazmaz.

![languages/go/chase.go üzerinde Translate to ASM'den sonra workbench86. Explorer'da c, python, go, java, cpp ve asm örnekleriyle languages klasörü ve artık chase.asm'yi içeren generated klasörü görünüyor. Editörde chase.go ve chase.asm sekmeleri açık. chase.asm'de çevrilmiş program var: MUART kurulumu, BL'yi UPORT2'ye yazan bir döngü, LOOP ile bekleme ve ROL BL,1. Durum çubuğunda 'Translated → chase.asm & assembled' yazıyor.](docs/screenshots/transpiler.png)

Transpiler yalnızca `main`'in içini okur: `{`'sinden onu kapatan `}`'ye kadar, Python'da `def main():`'den daha içeride olan satırları. Bir prototip, `main`'in çağrılması ve onu içeren bir yorum ya da string (birkaç satıra yayılan da) `main` değildir; ondan önceki ve sonraki fonksiyonlar okunmaz. Yorumlar, docstring ve `#if 0`'ın dışarıda bıraktığı satırlar kod değildir; `//` C, C++, Java ve Go'da yorum, Python'da tam sayı bölmesidir. Bir satırı ancak assembly o satırın yaptığını yapacaksa çevirir:

- İlk değer verilen değişken tanımları (`unsigned char val = 0x01`, `val := 0x01` ya da `i = 0` gibi) ve düz atamalar. Değer bir sayı, `'A'` gibi bir karakter ya da başka bir değişkendir, bir cast'in içinde de. Her değişken bir byte'tır; bu yüzden sayı bir byte'a sığmalıdır: -128'den 255'e, `0x00`'dan `0xFF`'ye ya da U+00FF'ye kadar bir karakter. Sığmayan, örneğin `300` ya da `0x1234`, dışarıda kalır; C, Java ve Go'nun 8 diye okuduğu `010` gibi sekizlik bir sayı da öyle.
- Sonsuz döngüler: `while (1)`, `while (true)`, Python'da `while True:`, Go'da `for {` ve koşulu boş bırakılmış `for (type i = x; ; i++)`.
- `port_init(PORT1, OUTPUT)` ve `port_init(PORT2, OUTPUT)`: `UCRREG1`–`UCRREG3`, `UMODEREG` ve `UPORT1CTL`'ye FFH yazar.
- `outport(PORT1, v)` ve `outport(PORT2, v)`: `UPORT1`'e ve `UPORT2`'ye gider.
- `delay_ms(n)`: bir `LOOP`'u n kere 130 tur döndürür, FFFFH turu aşınca SI'da bir dış sayaçla; gerçek zamana göre ayarlanmamıştır.
- `x++`, `x--`, `x = x + 1`, `x = x - 1`, n en çok 31 iken `x = x << n` (80286 kaydırma sayısını 32'ye göre alır) ve bir byte'ı döndüren `ROL`'a dönüşen döndürme kalıbı `(x << 1) | (x >> 7)`.

Gerisi `;` ile başlayan bir yorum satırı olur: `a = a * 3` gibi aritmetik, bir fonksiyon çağrısı, başka bir port, `*p = 5`, `#ifdef`'in ya da koşullu bir `#if`'in altındaki bir satır (hangi kısmın derleneceği burada bilinmez) ve bir `if`'in, `else`'in, `switch`'in ya da koşullu bir döngünün gövdesiyle birlikte her satırı.

Durum çubuğu bu yorum satırlarının kaç tane olduğunu ve hangileri olduğunu söyler: `Translated → x.asm & assembled. 2 lines were not translated (lines 4 and 5): they are ; comments in x.asm.` Pencere darsa daha azını söyler, sayıyı her zaman; tooltip'inde tamamı vardır. Değişkenler sırasıyla BL, DL, BH, DH, CL ve CH'de tutulur; yedinci değişken, onu kullanan satırlarla birlikte dışarıda kalır; bir gecikme, CL ya da CH'deki değişkeni `PUSH CX` ve `POP CX` ile korur. `main`'i olmayan bir dosya boş bir program verir ve durum çubuğu `Nothing was translated into x.asm: only what is inside main is translated, and this file has no main.` der. Çıktının başında `ORG 0100H` ve `INCLUDE PATCALLS.INC`, sonunda `MOV AH,04H` ve `INT 28H` vardır. n 1'den büyükken `x = x << n`, kartın 80286'sının çalıştırdığı 80186 biçimiyle n'lik bir `SHL` olur.

Bu bir compiler değil: tam çeviremediğini dışarıda bırakır ve bunu söyler. Koşul yok, kullanıcı tanımlı fonksiyon yok, iç içe control flow yok. Tek amacı, yüksek seviyeli bir dildeki döngünün assembly'de nasıl bir döngüye karşılık geldiğini göstermek.

## Örnek program kümesi

Araçla birlikte dört klasörde 53 assembly programı geliyor.

`examples/assignments/` klasöründe 28 laboratuvar ödevi var; PA01'den PA29'a kadar numaralı, PA18 yok. Sıraları laboratuvarın izlencesine uyar: byte aritmetiği ve register kopyalama, bellek doldurma ve string kopyalama, karşılaştırma ve bit inceleme, LED çıkışı, motor disk sayacı, ultrasonik yakınlık, potansiyometreyle motor sürme, stack işlemleri, hex display, piezo, keypad ile org, en sonda da interrupt vektörleri, IR2 sayacı, timer ve display'de motor hızı.

`examples/demos/` klasöründe 10 algoritma programı var: bubble sort, Fibonacci, faktöriyel, stack üzerinden string ters çevirme, `REP MOVSB` ile blok kopyalama, `REP STOSB` ile bellek doldurma, `CALL` ve `RET` gösterimi, display'de hex'ten ASCII'ye çevirme, bir geri sayım ve Memory kartının Program görünümü için ilk program olan dizi toplama.

`examples/hardware/` klasöründe cihaz seviyesinde 9 kısa program var; çoğu LED deseni (blink, chase, knight rider, zar, hepsi açık, hepsi kapalı), bunlara ek olarak bir ikili sayaç, `INT 28H` ile seri hatta merhaba yazan bir program ve bir piezo bip.

`examples/scripts/` klasöründe 6 program var. Dördü donanım köprüsü geliştirilirken yazıldı: `INT 28H` üzerinden bir display testi, 7 segment kodlarını `KYDBUF`'a (0000:047D) yazan bir display denemesi, bir piezo testi ve piezonun bağlı olduğu biti bulan bir port bit tarayıcı. Diğer ikisi Beethoven'ın iki ezgisini piezoda `UPORT1` üzerinden çalar: Neşeye Övgü (Ode to Joy) ve Für Elise'in açılışı. İki eser de kamu malıdır; notalar workbench86 için yazıldı.

`languages` altındaki sekiz örnek sayfanın içine gömülüdür ve bu 53'e dahil değildir.

## Ödevleri değerlendirme

`grader/`, öğrencilerin `.asm` dosyalarını öğretim elemanının bilgisayarında değerlendirir; sayfada "kontrol et" düğmesi yok. Test, girdileri (register, bellek, port) ve karşılaştırılacak çıktıları tanımlar: register'lar, bir adresten ya da label'dan başlayan bellek, PAT ekranındaki metin, `OUT` ile yazılan değerler. Bunların dışında hiçbir şeye bakılmaz; SP, IP ya da öğrencinin hangi register'ları seçtiği sonucu değiştirmez. Her test hem sabit vakalarla hem de tohumlu bir üreteçten gelen rastgele girdilerle çalışır. Beklenen çıktıları, aynı girdilerle çalıştırılan öğretim elemanının çözümü verir. Her girdiyle program iki kez çalıştırılır: bir kez register'lar 0'ken, bir kez de kartın bırakabileceği gibi içlerinde rastgele değerlerle (DF, IF ve TF yükleyicinin ayarladığı gibi kalır). Test, bir çıktıdan sonraki byte'ların değişmeden kalmasını da isteyebilir.

Kartı kullanan programlara, kartın zamanına göre ms cinsinden bir olay çizelgesi verilir: bir tuş, yaklaşan ya da uzaklaşan bir cisim, potansiyometre, bir kesme isteği. Programların sürdükleri çıkışlar karşılaştırılır: Port 1 ve Port 2'deki seviyeler, motorun DAC'ı, `OUT` ile yazılan değerler; her değişiklik zamanıyla birlikte. Önce sıra ve değerler karşılaştırılır. Sonra her süre testin toleransı kadar (varsayılan %10) sapabilir; süre bir önceki değişiklikten, bir olaya verilen yanıtta ise çözümün değişikliğinden önceki son olaydan sayılır. Çözümün kendisi de bütün süreleri o oranda kısaldığında da uzadığında da geçmek zorundadır; böylece test, çözümün kendi zamanlamasından daha sıkı olmaz. Kartta doğru çalışan, ama çözümden yalnız hızıyla ayrılmayan bir program yine de kalabilir: öbür seviyede biten bir ses, fazladan bir değişiklik demektir. Bu yüzden her ödev metni, hattın hangi seviyede durduğunu söyler. Değerlendirici kartın 8259'unu (kesme sonu, maske, öncelik, `STI`'dan sonraki komut) ve kesme bekleyen bir `HLT`'yi modelliyor; sayfa bunları modellemiyor.

```bash
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json teslimler/
```

Komut, her öğrenci için bir satırı olan bir CSV ile her öğrenciye kısa bir geri bildirim dosyası yazar. Dosyada sonuç (İngilizce: passed, wrong result, did not end, stopped on an error, does not assemble, nothing to grade, several .asm files), ilk başarısız girdi, beklenen ve elde edilen değerlerle birlikte, bir de bulunabilen en küçük başarısız girdi yer alır. `grader/examples` altında sekiz ödev var; her birinde görev metni, iskelet ve test bulunur: bellek ve register'larla çalışan PA04, PA09, PA10, PA11 ve PA12, kartı kullanan PA19 (motorun hızını pot belirler), PA24 (tuş takımında org) ve PA28 (piezoyu zamanlayıcı sürer). 6. föy (motor hızı) ve 9. föydeki hız ölçümü değerlendirilemiyor: simülatörün zamanlayıcısı zamanı değil komutları sayıyor; motor diskinin darbeleri de zamanla değil, Port 1 her okunduğunda geliyor. Test biçimi ve her föyde neyin değerlendirilebildiği [grader/README.md](grader/README.md) dosyasında.

## Klavye kısayolları

| Tuş | Eylem |
|---|---|
| `Ctrl+Enter` | Assemble edip yükle; yüksek seviyeli bir dilin sekmesinde Translate to ASM |
| `Ctrl+S` | Açık dosyayı indir; My files olarak kullanılan bir klasörün dosyasıysa klasöre kaydet |
| `Ctrl+Z` / `Ctrl+Y` ya da `Ctrl+Shift+Z` | Editörde geri al / yinele |
| `Ctrl+F` | Editördeyken bul ve değiştir |
| `F8` / `Shift+F8` | Yazarken denetimin işaretlediği sonraki / önceki satır, `.asm` sekmesinde |
| Mac'te `Cmd+tık`, öbür sistemlerde `Ctrl+tık` | Adın tanımlandığı yere git; `INCLUDE PATCALLS.INC` ya da bir PATCALLS adı üstünde PATCALLS.INC (built-in) sekmesini aç |
| Bul kutusunda `Enter` / `Shift+Enter` | Sonraki / önceki eşleşme |
| `Tab` | Bir sonraki sekme durağına git (8 sütunda bir), seçili satırları 8 boşluk içeri al ya da ghost completion'ı kabul et |
| Ghost completion görünürken `Alt+Down` / `Alt+Up` | Birden fazla kelime uyuyorsa sonrakini / öncekini göster (`AD`: önce `ADD`, sonra `ADC`) |
| `Shift+Tab` | Satırı ya da seçili satırları bir önceki sekme durağına geri al |
| Satır başındaki boşluklarda `Backspace` | Bir önceki sekme durağına kadar sil |
| `Escape`, ardından `Tab` ya da `Shift+Tab` | Editörden çık |
| `Enter` / `Shift+Enter` | Yeni satır üstteki satırın girintisiyle (etiketten sonra kod sütunundan) / en soldan başlar |
| `Ctrl+Shift+P` | Command palette |
| `F1` | ISA referans rehberini aç ya da kapat |
| `?` | Klavye kısayolları listesi; odak editörde ya da bir metin kutusunda değilken ve çalışan bir program yokken (program çalışırken `?` ona gider) |
| `Escape` | Açık pencereyi, bul çubuğunu, command palette'i, bağlam menüsünü ya da ghost completion'ı kapat. Editörün altındaki panelin sekme ve düğmelerinde ve Problems'te editöre dön |
| `Alt+1` / `Alt+2` / `Alt+3` | Explorer'a (gizliyse gösterip), editöre, debug paneline (gizliyse gösterip) odaklan |
| Yukarı ve aşağı oklar | Explorer'da ya da Problems'in satırlarında gez, ya da odaktaki debug panelini kaydır |
| Explorer'da sol ve sağ oklar | Klasörü kapat ya da aç, ya da üst klasöre veya ilk öğeye geç |
| Terminal ve Problems sekmelerinde sol ve sağ oklar | İki sekme arasında geç |
| `Enter` | Explorer'da seçili dosyayı aç. Problems'in bir satırında o satıra git. Memory kutusunda View, Watch kutusunda Add, terminal girişinde Send yerine geçer. Debug panelinde bir kartın başlığında `Enter` ya da `Space` kartı açar ya da kapatır |
| `F2` / `Del` | My files'taki seçili dosyayı yeniden adlandır ya da sil |
| Satır numarasına tıklama | Breakpoint koy ya da kaldır (her dosyanın kendi breakpoint'leri) |
| Editörde `F9` | İmlecin satırına breakpoint koy ya da kaldır; dosyanın breakpoint'lerini durum çubuğunda söyle |

Mac'te Enter, S, Z, Y ve F (bul) için `Ctrl` yerine `Cmd` de çalışır, `Alt` da `Option`'dır; command palette ise `Ctrl` ister. Tanıma gitme Mac'te `Cmd+tık`, çünkü orada `Ctrl+tık` sağ tıktır. How to use sayfasında kartlar arasında ok tuşları, Space, Page Up, Page Down, Home ve End ile gezilir; `F` Present'i açıp kapatır, `Esc` de Present'ten çıkar.

## Dizin yapısı

```
workbench86/
├── index.html                    giriş noktası, bütün script'leri yükler
├── README.md, README.tr.md       bu dosya, İngilizce ve Türkçe
├── CHANGELOG.md                  her build için bir kayıt
├── CONTRIBUTING.md               kurallar ve pull request akışı
├── SECURITY.md                   güvenlik sorunu nasıl bildirilir
├── CLA.md                        katkı sözleşmesi (CLA)
├── LICENSE                       AGPL-3.0-only
├── .github/workflows/test.yml    her push ve pull request'te tests/run.sh'i çalıştırır
├── core/
│   ├── cpu/
│   │   ├── core.js               bellek, register'lar, snapshot'lar, geri alma günlüğü
│   │   ├── decode.js             fetch, ModR/M, string komutları
│   │   ├── alu.js                ALU ve koşul testleri
│   │   ├── exec.js               opcode dağıtımı
│   │   ├── int28.js              PAT monitör çağrıları
│   │   ├── timing.js             Cycle ve Time için 80286 çevrim sayımı
│   │   └── warnings.js           program çalışırken uyarılar ve notlar
│   ├── assembler/
│   │   ├── parser.js             satırlar, ifadeler, directive'ler, geçişler
│   │   └── encoder.js            komut kodlama
│   ├── io/
│   │   ├── state.js              port haritası, çevre birimi durumu, timer, ses
│   │   └── ports.js              IN ve OUT işleyicileri
│   └── transpiler/
│       ├── compiler.js           yüksek seviyeli dilden assembly'ye
│       └── bridge.js             arayüz bağlantısı
├── app/
│   ├── main/                     editor.js, sim.js
│   ├── render/                   core.js, io.js, markdown.js (.md okuyucu)
│   ├── editor/                   tooltips.js, features.js, mdview.js (.md görünümü),
│   │                             analysis.js (yazarken denetim), goto.js ve
│   │                             symbols.js (tanıma gitme), patcalls-inc.js,
│   │                             problems.js (Problems sekmesinin listesi)
│   ├── files/                    core.js, tree.js, store.js, save.js ve
│   │                             sync.js (tarayıcıda saklama), paths.js,
│   │                             dirs.js ve drag.js (My files'ın klasörleri),
│   │                             folder.js, folder-io.js, zip.js,
│   │                             virtual.js (PATCALLS.INC (built-in))
│   ├── panels/                   layout.js, display.js, board.js (LED'ler, tuş takımı),
│   │                             settings.js (Settings, kartlar, görünümler),
│   │                             stepfx.js (What a Step wrote),
│   │                             stepbytes.js (adımın byte'ları, alan alan),
│   │                             bottom.js (Terminal ve Problems sekmeleri)
│   ├── highlighter/              render.js, constants.js
│   ├── guide/                    data.js, ui.js
│   ├── serial/                   core.js, upload.js
│   ├── ui/                       command-palette.js, search-replace.js,
│   │                             resize-handles.js, keyboard-nav.js,
│   │                             dialog-keys.js (pencereler ve klavye)
│   └── examples.js               örnek manifest'ini yükler
├── styles/                       7 stil dosyası, preprocessor yok
├── fonts/                        iki sayfanın da fontları: Atkinson Hyperlegible Next ve JetBrains Mono, SIL OFL 1.1, bkz. FONTS.md
├── howto/                        How to use sayfası, Türkçe ve İngilizce, 57 kart
│   ├── index.html
│   ├── howto.js                  gezinme, dil, tema, Present
│   ├── howto.css
│   └── img/                      ekran görüntüleri (WebP), diyagramlar ve çizimler (SVG)
├── grader/                       öğretim elemanının bilgisayarında değerlendirme, bkz. grader/README.md
│   ├── grade.js                  node grader/grade.js <test.json> <teslimler>
│   ├── runner.js                 bir programın motorda bir kez çalışması, zamanı ve 8259'u
│   ├── check.js                  test tanımı, rastgele girdiler, karşılaştırma, geri bildirim
│   └── examples/                 testleriyle sekiz ödev
├── examples/                     53 .asm programı ve manifest.json
│   ├── assignments/
│   ├── demos/
│   ├── hardware/
│   └── scripts/
├── tests/
│   ├── run.sh                    çalıştırıcı: ./tests/run.sh [suite]
│   ├── stubs.js                  tarayıcının yerine geçenler ve test yardımcıları
│   ├── engine-files.txt          motorun dosyaları yükleme sırasıyla; değerlendirici de okur
│   ├── grader.test.js            değerlendiricinin örnek ödevlerdeki testi
│   ├── grader-cli.test.js        grader/grade.js, bir teslim klasörü üzerinde
│   ├── grader/                   elle yapılmış hatalar ve başka yoldan doğru programlar
│   ├── engine.test.js            differential kontroller ve sabitlenmiş regresyonlar
│   ├── examples.test.js          örnek program kümesini assemble edip çalıştırır
│   ├── paths.test.js             My files'ın klasör yolları
│   ├── problems.test.js          Problems sekmesinin satırları
│   ├── editor.test.js            kelime listeleri, ipuçları, ISA rehberi, sütunlar
│   ├── import.test.js            Export, Import ve Open ile bir .hex ya da .bin
│   └── README.md
└── docs/
    ├── KNOWN_ISSUES.md           hâlâ açık olanlar ve kartta henüz görülmeyenler
    ├── hardware-guide.md         kart bağlantısı ve sorun giderme, İngilizce
    ├── lab-hizli-kullanim.md     laboratuvar hızlı kullanım notu, Türkçe
    ├── figures/                  build 15'ten kalma üç SVG diyagram, belgelerde kullanılmıyor
    └── screenshots/              bu README'deki görseller
```

## Tarayıcı desteği

| Tarayıcı | Simülatör | WebSerial yükleme |
|---|---|---|
| Chrome 89 ve sonrası | Evet | Evet |
| Edge 89 ve sonrası | Evet | Evet |
| Opera, Brave gibi diğer Chromium tarayıcılar | Evet | Web Serial API'yi koruyan sürümlerde evet |
| Firefox | Evet | Hayır, API yok |
| Safari | Evet | Hayır, API yok |

WebSerial ayrıca secure context ister; yükleme `https://` ya da `http://localhost` üzerinden çalışır, `file://` üzerinden çalışmaz. WebSerial olmayan bir tarayıcıda Device ve Upload and Run düğmeleri pasif kalır, üzerlerine gelince `WebSerial: Chrome/Edge only` yazar.

Dosyaların tarayıcıda saklanması ve zip yedeği bu tarayıcıların hepsinde çalışır. My files'ı bir klasörde tutmak File System Access API ister; bu API yalnızca Chrome ve Edge'de var.

Yerleşim üç sütunlu ve 1024 px'ten geniş bir masaüstü penceresi için yapıldı. Üst çubukta Upload and Run, Device ve Settings durur; How to use, ISA Guide, tema ve kaynak koda bağlantı ⋮ menüsündedir; Ports ve Export / Import, Settings'in sekmeleridir. Başlığın solundaki düğme dosyaları gizler, yerlerini editör alır; `Alt+1` ya da aynı düğme onları geri getirir, seçim hatırlanır. Üst çubuğun en sağındaki düğme debug panelini aynı şekilde gizler. `Alt+3` ya da aynı düğme onu geri getirir; komut paletinden Run, Step, Back ve Fwd de getirir. Pencere 1024 px'ten darsa üç sütun 641 px'e kadar daralarak yan yana kalır. Pencere 640 px ya da daha darsa sayfa kaydırılan tek bir sütun olur: önce dosyalar, sonra editör, en altta debug paneli. Editörün bölümü pencerenin %60'ı yüksekliğindedir; Assemble şeridi ve altındaki panel yer isteyince uzar, kodun en az altı satırı ve yatay kaydırma çubuğu görünür. Yüksekliği 600 px ya da daha az olan bir pencerede, örneğin %150-200 yakınlaştırılmış bir dizüstünde, şerit en çok bir buçuk satır yüksekliğindedir, üç sütunda editörün altındaki panel de daha alçaktır; şerit ve Problems açıkken editör dört satırını korur, durum çubuğu pencerede kalır: 1366×768'lik bir dizüstünde %200'de, tarayıcı penceresinde de (683×309 ile 683×324 arası) tam ekranda da (683×384). 380 px ya da daha alçakta Problems listesinin bir iki satırını gösterir ve kayar. 640 px ya da daha dar bir pencerede (1280×800'lük bir dizüstü %200'de 640×400'dür), hatalı bir Assemble sütunu şerit, editör ve durum çubuğu görünecek kadar kaydırır; editörün altındaki panel açıksa şerit, editör ve panelin üstü görünür, durum çubuğu panelin altında kalır.

## Test durumu

Motor, headless bir test düzeneğiyle sınanıyor. `tests/run.sh`, `tests/stubs.js` dosyasını `core/cpu`, `core/io` ve `core/assembler` altındaki dosyalarla birleştirip tarayıcı dışında çalıştırır; böylece assembler ve CPU bir sayfaya, DOM'a ya da cihaza gerek kalmadan çalıştırılabilir. `node` kullanır, node yoksa `osascript` üzerinden JavaScriptCore'a geçer. Transpiler'ı yalnız `editor.test.js` yükler. GitHub aynı script'i her push ve pull request'te `node` ile çalıştırır (`.github/workflows/test.yml`).

```bash
./tests/run.sh           # bütün suite'ler
./tests/run.sh engine    # tek bir suite
```

On beş suite var. Biri assembler'ı bağımsız bir assembler olan NASM'la karşılaştırıyor (differential): 294 kaynak satırı, aynı komut için NASM'ın verdiği byte'ları (ya da aynı işi yapan eşdeğer bir kodlamayı ya da, işaretli satırlarda, workbench86'nın hep verdiği byte'ları) veya bir hatayı vermek zorunda; birkaç bütün program da label yerleşimini ve ileri referansları denetliyor. Biri sonuçları ve flag'leri elle hesaplanmış 8086 değerleriyle karşılaştırıyor; differential testin şimdiye kadar bulduğu her hata için de ayrıca sabitlenmiş bir vakası var. Üçüncüsü örnek program kümesini baştan sona dolaşıyor ve 53 programın hepsinin assemble olmasını, en fazla 100.000 adım boyunca bilinmeyen bir opcode'a ya da uygulanmamış bir yola düşmeden çalışmasını şart koşuyor. Dördüncüsü Cycle ve Time'ın arkasındaki 80286 çevrim sayımını denetliyor: örnek programlardaki her komut için çözdüğü uzunluk assembler'ınkiyle aynı olmalı, küçük programlar da veri sayfasından elle toplanmış çevrim sayılarını vermeli. Beşincisi uyarıları denetliyor: her tür, ona yol açan adımda çıkmalı; doğru bir programda ve örnek programların hiçbirinde uyarı olmamalı. Altıncısı Markdown okuyucusunu denetliyor: `.md` dosyasındaki bir betik ya da HTML metin kalmalı, `javascript:` adresi bağlantı olmamalı, tablolar, listeler ve kod blokları doğru çıkmalı, tuhaf girdiler (binlerce iç içe alıntı, çok uzun bir başlık) onu kilitlememeli. Yedincisi değerlendiriciyi sekiz örnek ödevde deniyor: her çözüm kendi testinden geçmeli, elle yapılmış 42 hata yakalanmalı (17'si kartın aygıtlarında: yanlış port ya da bit, kesme sonu eksik, yanlış vektöre konmuş kesme yordamı, ters eşlenmiş tuşlar, perdesi kaymış nota), başka yoldan doğru olan 10 program geçmeli, testlerin yakalayamadığı 4 hata nedenleriyle birlikte listelenmeli; çizelgedeki kesmeler, cisimler ve portlar da karttaki gibi çalışmalı. Sekizincisi değerlendiricinin komut satırını bir teslim klasörü üzerinde çalıştırıyor. Dokuzuncusu `assembleSource`'u, yani Assemble düğmesinin yan etkileri olmadan çalışan assembler'ı denetliyor: örnek programlarda, DW satırı olan iki programda ve her birinin bozulmuş 36 kopyasında motorun hiçbir global değerini değiştirmemeli, Assemble onun döndürdüğünü göstermeli ve yüklemeli (başarısız bir Assemble önceden yüklü programı korumalı), 21 hata mesajı da olduğu gibi kalmalı. Onuncusu PATCALLS.INC (built-in) sekmesini ve tanıma gitmeyi denetliyor: metin 51 adın her birini bir kez yazmalı ve tablodaki değerlere assemble olmalı, tıklama kuralları küçük kaynaklarda tutmalı, örnek programlarda ve bir etiketi ikinci kez tanımlanmış kopyalarında 1.215 sıçramanın her biri assembler'ın sıçradığı satıra gitmeli. On birincisi My files'ın klasör yollarını (`app/files/paths.js`) denetliyor: New ve Rename kutusunun neyi alıp neyi reddettiği, eski sürümlerin adları, alınmış bir adın `-2`'si, büyük-küçük harf (`ı` ve `İ` dahil) ve ayrı yazılmış aksanlar, `__proto__` adlı bir klasör, bir zip'teki `aux.asm`'nin alacağı yeni ad (içinde 200.000 noktalık bir dizi olan adınki de, bir saniyenin çok altında) ve iki dosyayı aynı ada düşürecek bir klasör taşıma. On ikincisi Problems sekmesini denetliyor: `app/editor/problems.js`, `app/editor/analysis.js` ve `app/panels/bottom.js` ile birlikte düz nesnelerden kurulmuş bir sayfada yükleniyor. Örnek programlarda ve her birinin bozulmuş dört kopyasında, 265 kaynakta, satırları Assemble şeridinin satırları, sayısı da düğmenin gösterdiği sayı olmalı: denetimden sonra, bir satır yazılırken ve üste bir satır eklenince. Check while typing kapalıyken ve bir `.inc` sekmesinde listeyi Assemble doldurmalı, satırları da üste eklenen satırlarla kaymalı. Ayrıca o zamandan beri değişen bir satırın hatasının kalktığını, iki yeri birden değiştiren tek adımın aradaki hataları koruduğunu, kırmızı numaraları (bir `.inc` sekmesinde ve bir `.md` sekmesinde reddedilen Assemble'da da), yazmadan gelen bir değişiklikte gizlenen mesajı ve 400 rastgele düzenlemede `liveSame`'i; şeridin ilk düzenlemede ya da öne başka bir dosya gelince kalktığını, ama o zamandan beri gelen başka bir mesajın kaldığını, durum çubuğuna ve ekran okuyucuya kaç hata olduğunun ve ilkinin araya girmeyen tek bir canlı bölgeden bir kez gittiğini, şerit kapanınca (×'le de) silindiğini, denetimin çalışmadığı yerde üstüne gelmenin ve `F8`'in son Assemble'ın hatalarını okuduğunu ve onun metnine dönen bir Undo'nun hepsini geri getirdiğini, başka bir sekme üste satır ekleyince yazılan satırın işaretlenmediğini, Tab durağının satırı bir an kaybolan hatasına, yalnız kendi dosyasında, döndüğünü, bir satıra tıklamanın arada gelen bir değişikliği izlediğini, yeniden adlandırma, bir örneğin kopyası ya da silmenin satırları dosyayla birlikte götürdüğünü, açık dosya yokken Assemble, Upload ve Reset'in yüklü programı bıraktığını ve mesajlarının, reddedilen bir Assemble'ınki gibi, bir dosya öne gelince gittiğini, işaretli satır yokken `F8`'in ne dediğini de denetliyor. On üçüncüsü editörün kelime listelerini ve ISA rehberini motorla karşılaştırıyor: highlighter listesindeki, assembler'ın aldığı her mnemonic'in bir ipucu olmalı, `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ` ve `LOOPNZ` de dahil, her biri completion'da da bulunabilmeli; rehberin yazdığı her komut assemble olmalı, segment register'ları, her `INT 28H` çağrısı, timer, motor, ADC, girişler, interrupt denetleyicisi, `IN`, `OUT`, `HLT` ve `TF` için söyledikleri motorun yaptığı olmalı; imlecin sütununu karaktere, karakteri sütuna çeviren yardımcılar editörün tab'ı çizişiyle uyuşmalı; highlighter'ın renklendirdiği her kelime assembler'ın aldığı bir kelime olmalı, aldığı her kelime de renklendirilmeli, kabul etmediği altısı (`MOVS` gibiler ve `SEG`) komut yerinde düz kalmalı; rehberin kısayol tablosu bu README'ninki olmalı; düz nesnelerden kurulmuş iki sekmeli bir sayfada metin değişince breakpoint `linesFollow`'un koyduğu yere gitmeli, elle yazılmış değişikliklerde ve 300 rastgele değişiklikte, yeniden adlandırma, kopya, iki sekmeden birinde bırakılan klasör, silme, sayfa yenileme ve dolu depoda da doğru kalmalı, bir Run da çizildikleri her satırın komutunda durmalı, satırlar taşındıktan sonra da, 300 rastgele düzenleme turunda, Undo ve Redo'dan sonra da, bir ve iki sekmede, her biri 200 turda; Translate to ASM yalnızca `main`'i okumalı, bir satırı ancak assembly aynı işi yapıyorsa çevirmeli, dışarıda bıraktığı satırları, bir byte'a sığmayan değerler de dahil, saymalı, yorumları saymamalı; Watch listesi sayfa yenilenince geri gelmeli. On dördüncüsü Export ile Import'u (`app/main/editor.js`) düz nesnelerden kurulmuş bir sayfada denetliyor: Export'un biçimini ve Intel HEX'i okuyan kod satır satır (checksum, uzunluk, bitiş kaydı, genişletilmiş adres ve başlangıç adresi kayıtları, başa saran ve sarmayan bir kayıt, başlangıç satırı, reddedilen satırlar), bir Import'un nereden başladığı ve neyi saydığı, editörün üstünde bıraktığı not, ekran okuyucunun duyduğu ve Export'un metni; 53 örnek programın hepsinde Export ve onun Import'u aynı belleği, başlangıcı ve metni vermeli; assembler FFFF'i aşan bir satırı ya da `ORG`'u reddetmeli; Browse'tan ve Open'dan gelen bir `.hex` ya da `.bin` belleğe, Open'ın aldığı öteki dosyalar eskisi gibi My files'a gitmeli, okunamayan bir dosya da adıyla söylenmeli. On beşincisi, tarayıcı olmadan, bir dosyadan ya da programdan metin veya ad alan sayfa kodunu denetliyor: altı dosya türünün renklendiricileri ve bir denetimin işaretlediği satır, Memory kartının ASCII sütunu, renkli katmandaki U+0000, bir dosya adının ya da bir watch'ın nasıl arandığı (`constructor` ya da `__proto__` hiçbir şey bulmamalı), Markdown okuyucusunun uzun satırlardaki işi, bir zip'in sınırları ve notu. Bu suite'ler sırasıyla 306, 96, 55, 16, 17, 46, 311, 16, 44, 31, 82, 55, 217, 98 ve 94 kontrol çalıştırıyor ve hiçbiri başarısız olmuyor. Bir suite hata bildirirse script sıfırdan farklı bir çıkış koduyla biter. Ayrıntılar [tests/README.md](tests/README.md) dosyasında.

`app/` altındaki koddan yalnız Markdown okuyucusu (`app/render/markdown.js`), Export, Import ve Open (`app/main/editor.js`'teki bölümleri), My files'ın klasör yolları (`app/files/paths.js`), tanıma gitmenin metni ve kuralları (`app/editor/patcalls-inc.js`, `app/editor/symbols.js`, kullandıkları `app/highlighter/constants.js` kelime listeleriyle), Problems sekmesinin listesi ile sayısı (`app/editor/problems.js`, `app/editor/analysis.js`, `app/panels/bottom.js`, yeniden adlandırma, kopya ve silmenin `app/files/dirs.js` ile `app/files/save.js`'te taşıdıklarıyla, `app/render/core.js`'teki `sLog` ve şeridin yardımcılarıyla), ipuçlarıyla ISA rehberi (`app/editor/tooltips.js`, `app/guide/data.js`), metin değişince breakpoint'lerin gittiği satırlar (`app/editor/analysis.js`'teki `linesFollow`, `app/main/editor.js`'teki `bpProgram` ve `lineNow`) ve on beşinci suite'in okuduğu kod (`app/highlighter/render.js`, `app/panels/display.js`, `app/examples.js`, `app/editor/features.js`'teki `evalWatch`, `app/files/tree.js`'teki `getFileIcon` ve `app/files/zip.js`'teki zip okuyucusu) testlerin kapsamında; editörün geri kalanı, paneller ve donanım köprüsü hâlâ elle kontrol ediliyor. Otomatik bir tarayıcı test paketi yok. v3'teki dosya saklama, klasör ve zip kodu ile My files'ın klasörleri, depoya dahil olmayan betiklerle headless Chrome'da denendi.

workbench86 fiziksel kartta da kullanıldı. Program yükleme yolundaki bir hata, workbench86'nın yazarı olmayan bir öğrencinin yaptığı bir lab oturumunda bulundu; hata yalnızca `ORG` değeri varsayılan adresten farklı olan programlarda ortaya çıkıyordu. Nisan 2026'daki kart oturumlarında `C 0080:0100` ve `G 0080:0100` ile yapılan yüklemeler çalıştı; o build kartın piezosunda iki şarkı çaldı. Ekim 2026'nın ilk lab haftasında öğrenciler kendi dizüstü bilgisayarlarını bağladı ve yüklemeler `PAT:` isteminden sonra sürekli başarısız oldu; bir lab raporuna göre yüklemeler bir seri port hatası çıkana kadar çalışıyordu. v2 kodda bulunan sorunları düzeltiyor ve Nisan build'indeki `0080:` segment önekini geri getiriyor. Bu sürüm test paketiyle, kodu modellenmiş bir PAT monitörüne karşı çalıştıran çevrimdışı bir düzenekle ve Chrome'da sahte bir seri portla denendi; gerçek bir kartta henüz denenmedi. Doğrulanmak için hâlâ kart bekleyen maddeler [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#not-yet-seen-on-a-board) dosyasında listeleniyor.

## Bilinen sınırlar

- WebSerial yalnızca Chromium'da var. Firefox ve Safari simülatörü ve etrafındaki her şeyi çalıştırır ama karta yükleme yapamaz.
- `INCLUDE` yalnızca `PATCALLS.INC` dosyasını kabul eder. Başka bir `INCLUDE` satırı assembler hatası verir.
- Yazarken denetim 262.144 karakterden uzun bir dosyayı (düz ASCII'de 256 KB) ve denetimi yarım saniyeden uzun süren bir dosyayı atlar; Assemble onları yine denetler.
- Eski programlar byte'larını korusun diye assembler'ın bazı kuralları MASM'dan farklıdır: yalın bir label adresini verir, yani `MOV AX,COUNT` bir `COUNT DW` değişkeninin adresini yükler (değişkeni okumak için `[COUNT]` yazın); boyutunu belirleyen bir şey taşımayan bellek operandı word sayılır; baştaki `0` ve `H` eki olmayan hex rakamları sayıyı hex yapar; değerler 16 bitte başa sarar; `/` JavaScript'in bölmesidir; bir label iki kez tanımlanabilir. Liste [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#assembler) dosyasında. `PUSHA`, `POPA`, sayıyla shift ve sabitli `IMUL` dışındaki 80186 ve 80286 eklemeleri assemble edilmez.
- Far `CALL`, far `JMP` ve far `RET` uygulanmadı; dolaylı `JMP` ve `CALL`, protected mode ve FPU da yok. CPU modeli real mode'un bir alt kümesi.
- Geri adımlama en fazla 500 Step'i kapsar, Run ile çalışan hiçbir şeyi kapsamaz. Daha eskisi silinmiş olur; oraya dönmek için Reset'e basıp programı yeniden çalıştırmak gerekir.
- MUART timer'ı zamanı değil, çalışan komutları sayar. Timer ya da `WTNMS` kullanan programlar Max'ten düşük hızlarda dakikalar sürer. Cycle ve Time 80286 saat çevrimlerini sayar, ama simülatördeki timer bunları kullanmaz.
- Potansiyometre, ultrasonik ve optik girişlerin kontrolü yok, sabit değerlerde kalırlar. IR0 ve IR1 hiç tetiklenmez; PIC maskesi ve timer saat seçimi dikkate alınmaz.
- Piezo sabit 1 kHz çalar, bu yüzden `PZO`'yu açıp kapatarak elde edilen perde duyulmaz. `TONE` ve `NOTOFF` yalnızca simülatörde çalışır.
- Simülatör SS=0080 ve SP=FFF0 ile başlar. Kartta SS 0F80, SP 0800'dü.
- Export, programın 0080 segmentindeki aralığının Intel HEX değil, sade dökümünü yazar: programın çalışırken bu aralığın dışına yazdığı, örneğin yığını, dökümde yoktur.
- Intel HEX yükleme yolunun düğmesi yok ve `ORG 0100H` varsayar.
- Transpiler bilerek kısıtlı: koşul yok (`if`, `else` ve koşullu döngü yorum olarak dışarıda kalır ve sayılır), kullanıcı tanımlı fonksiyon yok, iç içe control flow yok, yalnızca sonsuz döngüler var ve en fazla altı değişken olur.
- Dosyalar yalnızca bu bilgisayardaki bu tarayıcıda saklanır. Başka bir bilgisayarda, site verileri silindikten sonra ya da kapanmış bir gizli pencerede yoktur, Safari de site yedi gün açılmazsa onları siler; ortak bir bilgisayarda aynı tarayıcıyı açan bir sonraki kişi de onları görür. Dosyaları tek tek ya da zip olarak indirin.
- My files'ı bir klasörde tutmak yalnızca Chrome ve Edge'de çalışır, alt klasörleri 4 kat derinliğe kadar okur, oradaki dosyaları silmez; oradaki klasörleri de yeniden adlandırmaz, taşımaz, silmez.
- My files'ın klasörleri command palette'te yok: New folder Explorer'ın sağ tık menüsünde; New ya da Rename kutusuna yazılan bir yol da klasör açar. Eski bir sürüm klasördeki dosyayı tam yoluyla, düz listede gösterir; bu sürümün taşıdığı bir dosyaya yaptığı değişiklik eski adla, taşınan dosyanın yanında kalır.
- 1024 px'in altında üç sütun dardır; telefonda sayfa kaydırılan uzun tek bir sütundur.
- Otomatik bir tarayıcı test paketi yok.
- Applications Module'den yalnız iki LED çubuğu çizilir. Motor, encoder ve algılayıcılar I/O Log, Settings'in Ports sekmesi ve PAT Display kartı üzerinden okunur. `EXIT`'ten sonra LEDs kartı son deseni gösterir; kartta ise monitör portları sıfırlar ve LED'ler söner.
- Kart bağlıyken debug paneli kilitlidir. Kart sayfaya durum bilgisi göndermez; portları tek tek karta aktaran canlı bir köprü de yoktur.
- Karttaki keypad ve display denetleyicisinin adresi bilinmiyor, kartın tuş takımının hangi kodları verdiği de. Keypad kartı, PC klavyesi gibi ASCII kodları verir.

Tam liste [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) dosyasında.

## Katkı

Issue ve pull request açabilirsiniz; pull request'ler, açan kişi [CLA.md](CLA.md)'yi imzaladıktan sonra birleştirilir. Proje, klasik script olarak yüklenen sade modern JavaScript (optional chaining ve `??` dahil ES2020) ile sade CSS'ten oluşuyor; build adımı, bundler ve framework yok ve böyle kalacak.

Başlamadan önce bilmekte fayda olan birkaç kural:

- İki boşluk girinti, tek tırnaklı string'ler, modül seviyesinde fonksiyonlar. `app/ui/` içindeki eklentiler kendilerini bir IIFE'ye sarar.
- Yeni bir çevre birimi için `core/io/ports.js` içinde bir port işleyicisi, `core/io/state.js` içinde durumu ve `app/guide/data.js` içindeki port belgelerinde bir kayıt gerekir.
- Yeni bir komut için mnemonic'in `core/assembler/parser.js` içindeki `isInstruction()` listesine eklenmesi, `core/assembler/encoder.js` içinde kodlama, `core/cpu/exec.js` içinde bir case, `app/highlighter/constants.js` içinde anahtar kelime, `app/editor/tooltips.js` içinde bir ipucu ve `app/guide/data.js` içinde bir satır gerekir.
- Push etmeden önce `./tests/run.sh` çalıştırın. Bütün örnek program kümesini assemble edip çalıştırır; regresyon testi budur.

Daha uzun notlar [CONTRIBUTING.md](CONTRIBUTING.md) dosyasında. Tek dosyalık bir yamadan büyük her değişiklik için önce bir issue açın. Güvenlik sorunları issue ile değil, gizli olarak bildirilir: bkz. [SECURITY.md](SECURITY.md).

## Teşekkür

workbench86, Hacettepe Üniversitesi Bilgisayar Mühendisliği Bölümü'nde okutulan BBM436 Mikroişlemciler Laboratuvarı dersi için yapıldı. Dersi veren Doç. Dr. Harun Artuner'e, problemi ortaya koyduğu ve çalışma boyunca yol gösterdiği için teşekkür ederim. Tasarım ve uygulama bana ait.

Port haritası, INT 28H çağrı kümesi ve C komutu yükleme protokolü, kartın kendi ROM monitörünün davranışı gözlenerek çıkarıldı. Komut ve çevre birimi semantiği için Intel 8086 kullanıcı kılavuzu ile Intel 8256 MUART datasheet'i kaynak alındı.

## Lisans

Telif hakkı (C) 2025-2026 Nezih Arhan Tözenbilek. workbench86 özgür bir yazılımdır ve GNU Affero Genel Kamu Lisansı'nın yalnız 3. sürümüyle (AGPL-3.0-only) dağıtılır; bkz. [LICENSE](LICENSE). Herkese açık depodaki 17 Kasım 2026'ya kadarki bütün commit'ler MIT Lisansı ile yayımlandı ve onlar için bu lisans geçerliliğini koruyor. AGPL'nin izin vermediği kullanımlar için (örneğin kapalı kaynaklı bir ürün ya da hizmet) yazardan ticari lisans alınabilir: <https://github.com/natozenbilek>.

`fonts/` içindeki fontlar, Atkinson Hyperlegible Next ve JetBrains Mono, SIL Open Font License 1.1 ile lisanslıdır ve ayrılmış font adları (Reserved Font Name) yoktur; bkz. [fonts/FONTS.md](fonts/FONTS.md).

DIGIAC 2000'i LJ Technical Systems (LJ Create) üretir. workbench86 onlar tarafından yapılmadı, onaylanmadı ve desteklenmiyor; ürün adları yalnızca hangi eğitim setiyle çalıştığını söylemek için geçiyor.
