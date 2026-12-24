# workbench86 kılavuzu

Sayfanın yaptığı her şey ve nasıl yaptığı. Hızlı başlangıç [README.tr.md](../README.tr.md) dosyasında.

workbench86, tarayıcıda çalışan bir IDE ve bir 80286 simülatörüdür. 8086 assembly ile bir program yazarsınız, register'lara ve belleğe bakarak onu simülatörde adım adım çalıştırırsınız, sonra laboratuvardaki karta, 80286 CPU kartlı DIGIAC 2000'e yüklersiniz (bkz. [Kart](#kart)).

Chrome ya da Edge kullanın. Editör ve simülatör her tarayıcıda çalışır. Programı karta yükleme Chrome ve Edge'de denendi (bkz. [Tarayıcı desteği](#tarayıcı-desteği)).

İlk kez mi geldiniz? [README.tr.md](../README.tr.md) dosyasındaki ilk programı ya da aşağıdaki [Kısa bir ilk program](#kısa-bir-ilk-program) bölümündekini yapın. Sonra [Editör](#editör), [Çalıştırma düğmeleri](#çalıştırma-düğmeleri), [Debug paneli](#debug-paneli) ve [Program yazmadan önce bilmekte fayda var](#program-yazmadan-önce-bilmekte-fayda-var) bölümlerini okuyun. Kılavuzun geri kalanı, bir şeye bakmanız gerektiğinde okumanız içindir.

## Kısa bir ilk program

En kısa başlangıç sayfanın kendisinde: karşılama ekranında First lesson'a ya da üst çubuktaki ⋮ menüsünde How to use'a basın. İlk derste iki satırlık bir programı küçük adımlarla, Step ile çalıştırır ve geri gelirsiniz. İkincisinde programı değiştirip assemble edersiniz. Üçüncü dersin konusu Run, Pause, hız ve Reset; dördüncüde Assemble bir hata bulur, beşincide bir Step'in ne yaptığını okursunuz, altıncı Step'in yanındaki listeyi, yedinci dosyaları ve kaydetmeyi, sekizinci karta giden kabloyu, dokuzuncu bir harfin o kablodan nasıl gittiğini, onuncu kartın nasıl bağlandığını, on birinci bir yüklemeyi, on ikinci yüklemenin hatalarını, on üçüncü kart bağlıyken sayfanın durumunu anlatır, sonuncusu hepsini tek bir çizimde toplar. Nasıl işledikleri [Dersler](#dersler) bölümünde. Aşağıda daha uzun bir program var; onu kendiniz yazacaksınız.

Sayfada üç sütun var. Solda Explorer durur: dosyalarınız ve örnekler. Ortada editör durur. Sağda Debug paneli durur: çalıştırma düğmeleri panelin üstündedir, register'lar ve bellek onların altındadır.

Bu program 5 ile 3'ü toplar. Yazmak için Explorer'ın üstündeki New'e basın, `toplam` yazın ve `Enter`'a basın. New ilk üç satırı yazar. Öbür beş satırı onların altına yazın. `;`'den sonraki açıklamalar yalnız sizin içindir, onları yazmayabilirsiniz.

```asm
; toplam
        ORG     0100H
        INCLUDE PATCALLS.INC

        MOV     AL,5        ; AL = 5
        MOV     BL,3        ; BL = 3
        ADD     AL,BL       ; AL = AL + BL = 8
        MOV     AH,EXIT     ; AH = 4: EXIT çağrısı
        INT     28H         ; monitörü çağır: program biter
```

- `ORG 0100H` programın bellekte nereden başladığını söyler: 0100H offset'inden (bkz. [Program yazmadan önce bilmekte fayda var](#program-yazmadan-önce-bilmekte-fayda-var)).
- `INCLUDE PATCALLS.INC`, kartla birlikte gelen assembler olan Merlin'e kartın portlarının ve INT 28H çağrılarının adlarını verir, örneğin `EXIT`'i. workbench86 bu adları zaten bilir; satır, aynı dosya Merlin'de de çalışsın diye durur.
- `MOV AH,EXIT` ve `INT 28H` programı bitirir. `INT 28H` kartın monitörünü, yani kartın ROM'undaki programı çağırır; AH hangi servisi istediğinizi söyler. `EXIT` (04H) programı bitirir (bkz. [PAT monitör çağrıları](#pat-monitör-çağrıları-int-28h)).

Şimdi programı komut komut çalıştırın:

1. Assemble'a ya da `Ctrl+Enter`'a basın. Sayfanın altındaki durum çubuğunda `Assembled 5 instructions. CS:IP=0080:0100 SP=FFF0` yazar. Editör 5. satırı mavi bir çizgiyle işaretler: 5. satırda çalışacak sıradaki komut var.
2. Step'e basın. `MOV AL,5` çalışır, editör 6. satırı işaretler. General purpose registers kutusunda AL = 05 görünür.
3. Step'e dört kez daha basın. `ADD AL,BL`'den sonra AL 08 olur. `INT 28H`'den sonra durum çubuğunun sol ucundaki durum etiketi HALTED gösterir, durum çubuğunda da `HALT. 5 instr.` yazar.
4. `← Back`'e basın. Son Step'i geri alır: program yine `INT 28H`'den öncedir, editör 9. satırı işaretler, durum etiketi READY gösterir.
5. Reset'e, sonra Run'a basın. Program durmadan baştan sona çalışır, durum etiketi yine HALTED gösterir.

Aşağıdaki bölümler bu düğmelerin her birini anlatır.

## Özellikler

### Editör

Editör ortadaki sütundur. Açık her dosya için bir sekmesi vardır. Bir sekmenin ya da durum çubuğunun sağındaki dosya türünün üzerine gelince klasör ve dosya görünür. Syntax highlighting assembly'yi ve transpiler'ın okuduğu beş dili kapsar.

`F1` ISA referans rehberini açar; rehberde Overview, Registers, Instructions, Addressing ve I/O & Peripherals sekmeleri var. Bir mnemonic'in ya da register'ın üzerine gelince de ne işe yaradığı görünür. Bir label'ın ya da başka bir adın üzerine gelince öbür kullanımları vurgulanır.

`Enter` yeni satırı üstteki satırın girintisiyle başlatır. `.asm` dosyasında, satır başındaki bir label'dan sonra, yeni satırı kod sütunundan (8 boşluk) başlatır. `Shift+Enter` yeni satırı en soldan başlatır. `Tab` bir sonraki sekme durağına (8 sütunda bir, editörün tab boyu) gider ya da seçili satırları içeri alır.

`.asm` sekmelerinde editör ghost completion sunar: imleçten sonra bir kelimenin kalanını gri olarak gösterir. Örneğin satırın başında `AD` yazın. İmleçten sonra gri bir `D` belirir ve `ADD` olur. Kabul etmek için `Tab`'a basın ya da yazmaya devam edin. Öneri görünürken `Tab` onu kabul eder, bir sonraki sekme durağına gitmez. Birden fazla kelime uyuyorsa `Alt+Down` ve `Alt+Up` sonrakini ve öncekini gösterir: `AD`'den sonra `Alt+Down` `ADC`'yi gösterir.

Editördeyken `Ctrl+F` bul ve değiştir çubuğunu açar. Düz metin arar, düzenli ifade (regex) kabul etmez. Büyük-küçük harf düğmesi açık değilse harf farkına bakmaz. Replace ve Replace All düğmeleri var. `Enter` sonraki, `Shift+Enter` önceki eşleşmeye gider.

`Ctrl+Shift+P` command palette'i açar: bir komutu adının bir parçasını yazarak bulun.

Editörün geri alma (undo) geçmişi tarayıcının değil, kendisinindir. 200 durum tutar. `Ctrl+Z` ve `Ctrl+Y` yalnızca editörde çalışır. Sekme değiştirince geri alma listesi boşalır.

Assemble hata bulduğunda editörün üstündeki bir şerit hataları her biri bir satırda listeler. Hatalı satırların numaraları kırmızı olur, editör de ilk hataya kayar. İki ya da daha çok hatada durum çubuğu kaç hata olduğunu ve ilkini gösterir, örneğin `3 errors. Line 6: Unknown name SZTABLEX`; ipucunda da aynısı görünür. Tek hatada durum çubuğu o hatayı gösterir.

`.asm` sekmesi siz yazarken de denetlenir. Yazmayı bıraktıktan kısa bir süre sonra metin hiçbir şey yüklenmeden assemble edilir: register'lar, bellek ve durum çubuğu olduğu gibi kalır. Assemble olmayacak bir satırın numarası kırmızı olur, kodunun altına dalgalı bir çizgi çekilir. Mesajı görmek için ikisinden birinin üstüne gelin. Yazmakta olduğunuz satır, imleç o satırdan çıkana kadar işaretlenmez. Sekmelerin sağındaki bir düğme ✓ ya da hata sayısını gösterir ve Problems sekmesini açar. `F8` sonraki işaretli satıra, `Shift+F8` öncekine gider.

Problems sekmesi editörün altındaki panelde, Terminal'in yanındadır. Düğmenin saydığı hataları her biri bir satırda listeler, örneğin `Line 14: Unknown label HERE1`. Bir satıra tıklamak ya da `Enter` imleci o satırın başına götürür ve mesajı gösterir, `F8` gibi. `Escape` editöre döner, panel açık kalır.

Mac'te `Cmd+tık`, öbür sistemlerde `Ctrl+tık` bir adın tanımlandığı yere gider: bir label'a, bir `EQU` adına ya da bir `DB` veya `DW` satırına. `INCLUDE PATCALLS.INC` satırında ya da programın kendisinin tanımlamadığı bir PATCALLS adında PATCALLS.INC (built-in) açılır. Bu, her adı, değerini ve ne olduğunu anlatan bir satırı gösteren salt okunur bir sekmedir. workbench86 onu kendi tablosundan yazar, yani bu dersin dosyası değildir.

#### Editör ayrıntıları

Ghost completion: satırın başında mnemonic'leri ve satır başlatabilen directive'leri (`ORG`, `DB`, `DW`, `END`, `INCLUDE`) önerir. Bazı adlar aynı harflerle başlayan öbürlerinden sonra gelir: `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ`, `LOOPNZ` ve sekiz sıçramanın öbür adları (`JNA`, `JNAE`, `JNB`, `JNBE`, `JNG`, `JNGE`, `JNL`, `JNLE`). Bu yüzden `AD` önce `ADD`'yi, `JN` önce `JNC`'yi önerir. `PUSH` ya da `JNA` gibi zaten tam olan bir kelimeye öneri gelmez. `PUS` önce `PUSH`'u, sonra `PUSHF`'i ve `PUSHA`'yı gösterir; böylece her kelimeye ulaşılır. Operand alanında ghost completion önce register'ları, sonra label'ları ve `EQU` adlarını, en son `PATCALLS.INC` sembollerini önerir. Port yazılacak yerde (`OUT`'tan sonra ve `IN AL,`'den sonra) önce kartın portları, sonra `DX` gelir.

Command palette bir komutu, adının bir parçasıyla bulanık eşleşmeyle (fuzzy match) bulur. 37 komutu var: dersler, assemble, yazarken bulunan sonraki ve önceki hata, Problems, tanıma gitme, PATCALLS.INC (built-in), run, step, Step'in yanındaki menünün beş adımı, geri ve ileri adım, imlecin satırına breakpoint, reset, tema, Ports, Export/Import, ISA rehberi, Connect Device, Upload Program, iki zip işlemi dahil dosya işlemleri, sekme kapatma, bütün panelleri katlayıp açma, Settings, dosyaları, Debug panelini ve bayt sütununu gizleyip gösterme.

Hiç sekme açık değilken bir karşılama ekranı New file, Open a file from this computer, First lesson (sonra adıyla birlikte Next lesson) ve Start with assignment PA01 seçeneklerini sunar. Arkasındaki editör odak ve yazı almaz. Assemble ve Upload o zaman bir dosya açmanızı söyler ve yüklü programı, çalışıyor olsun olmasın, olduğu gibi bırakır. Mesaj bir dosya öne gelince gider. Reset o programı yüklendiği gibi baştan başlatır ([Çalıştırma düğmeleri](#çalıştırma-düğmeleri)).

Hata şeridi: uzun bir liste şeridin içinde kayar; şerit yaklaşık beş hata boyundadır ve liste ilk hatadan başlar. Altta yarım kalan bir satır devamı olduğunu gösterir. `Tab` listeyi geçip şeridin ×'ine (Dismiss the errors) gider; × odağı editöre geri verir. Problems aynı hataları her biri bir satırda listeler. Ekran okuyucuya bütün liste değil, durum çubuğundaki satır bir kez ve araya girmeden okunur. Listenin adı Errors'tır; seçip kopyalayabilmeniz için tıklanınca odak alır. Şerit o dosyadaki bir sonraki düzenlemeye kadar, Check while typing kapalıyken de, ya da öne başka bir dosya gelene kadar kalır. Satır numaraları assemble ettiği metnin numaralarıdır. Durum çubuğundaki satır da şeritle birlikte gider. Reddedilen bir Assemble (bir Markdown sekmesinde ya da açık dosya yokken) ve reddedilen bir Upload da aynı yoldan gider. O zamandan beri şeride başka bir mesaj, örneğin bir klasör hatası gelmişse, o mesaj kalır.

Yazarken denetim: yazdığınız satıra değmeyen bir değişiklik, örneğin başka bir workbench86 sekmesinden gelen, işaretlerini bırakır. Böyle bir değişiklik üste satır eklerse yazdığınız satır onlarla kayar ve yine işaretlenmez. 256 K karakterden uzun ya da denetimi yarım saniyeden uzun süren bir dosya yazarken denetlenmez; düğmede … görünür. Settings'in View sekmesindeki Check while typing bu denetimi kapatır.

Problems sekmesi: liste siz yazdıkça ve sekme değiştirdikçe güncellenir. Hata yoksa No problems yazar. `.asm` olmayan bir sekmede hataların `.asm` dosyalarında arandığını söyler, sekmede sayı görünmez. Check while typing kapalıysa, dosya denetim için fazla uzunsa ya da dosya `.inc` veya `.txt` ise (Assemble bunları da assembly sayar) denetim çalışmaz. Orada listeyi Assemble doldurur: o dosyanın son Assemble'ının hatalarını, kırmızı numaraların gösterdiği satırları, bir sonraki Assemble'a kadar gösterir. Satırların üstündeki bir cümle bunu söyler. Kırmızı bir numaranın üstüne gelmek ve `F8` de mesajlarını gösterir. Bir hatanın üstüne satır eklenir ya da silinirse hatanın satırı da kırmızı numarası da onunla kayar. O zamandan beri değişen bir satırdaki hata ikisinden de bir sonraki Assemble'a kadar kalkar; satırların üstündeki cümle de değişen satırların Assemble'ı beklediğini söyler. Bütün hatalar böyle kalkınca sekmede sayı görünmez; liste hata yok demez, yeniden Assemble etmenizi söyler. İki yeri birden değiştiren tek bir adım, örneğin hızlı düzeltmeleri geri alan bir Undo ya da Replace All, aradaki satırların hatalarını korur. Assemble edilen metne geri dönen bir Undo bütün hataları geri getirir. Üstüne satır eklenip kalktıkça odaktaki satır odağı korur; satırı bir an kaybolan hataya odak geri döner. Sayfa yenilenince panel yine Terminal'le açılır. Sağındaki × paneli gizler. Editör sütunu darsa terminalin G, T ve Copy düğmeleri panel başlığının ikinci satırına iner. Panel bu satır kadar uzar, böylece terminalin metni yüksekliğini korur.

Tanıma gitme: iki kez tanımlanmış bir adda, assembler'ın okuduğu gibi, tıklanan yerin üstündeki tanıma, üstte tanım yoksa sonuncusuna gider. Tuş basılıyken fare böyle bir adın üstüne gelince tıklamanın nereye gideceği yazar. Yazarken denetim için fazla uzun ya da yavaş bir dosyada bunu ancak orada bir tıklamadan sonra, bir sonraki düzenlemeye kadar yazar. Hiçbir yerde tanımlanmamış bir ada tıklanınca bu söylenir. Command palette'te imleçteki ad için Go to Definition ve Open PATCALLS.INC (built-in) var. PATCALLS.INC sekmesi saklanmaz, indirilmez, assemble edilmez, karta yüklenmez; sayfa yenilenince kapanır.

### Çalıştırma düğmeleri

Çalıştırma çubuğu, sağ sütun olan Debug panelinin üstündedir. Soldan sağa Assemble, `← Back`, `▾`'siyle Step, `Fwd →`, Run ve Reset, ardından hız menüsü bulunur. Çubuk, panel kayarken üstte kalır.

Assemble editördeki metni byte'lara çevirir ve onları simülatörün belleğine yükler. Register'lara da başlangıç değerlerini verir (bkz. [Program yazmadan önce bilmekte fayda var](#program-yazmadan-önce-bilmekte-fayda-var)), editör de ilk komutun satırını işaretler. Düğmeye ya da `Ctrl+Enter`'a basın. `.c`, `.cpp`, `.py`, `.java` veya `.go` sekmesinde aynı düğmenin üstünde Translate to ASM yazar (bkz. [Transpiler](#transpiler)). Bir örnek açıldığında ya da sekmesine geri dönüldüğünde assemble edilir ve simülatör sıfırlanır. Kendi dosyalarınız ve `languages` örnekleri Assemble'a basmanızı bekler.

Step, editörün işaretlediği satırdaki komutu çalıştırır. Editör sonra çalışacak sıradaki satırı işaretler. Debug panelinin en üstteki kutusu olan Current instruction, az önce çalışan komutu gösterir. [Kısa bir ilk program](#kısa-bir-ilk-program) bölümünde ilk Step 5. satırdaki `MOV AL,5`'i çalıştırır, editör de sonra 6. satırı işaretler. Sıradaki satır görünmüyorsa editör o satıra kayar. `REP` ön ekli bir string komutu tek Step'te sonuna kadar çalışır. Bir interrupt'ın (kesme) sırası geldiğinde Step komut yerine interrupt'ı alır (bkz. [Model ve basitleştirmeler](#model-ve-basitleştirmeler)).

Simülatör adımlarınızın bir geçmişini tutar, böylece geri gidebilirsiniz. Her Step geçmişte bir kayıttır. Bütün bir Run da tek kayıttır, `▾` menüsündeki her büyük adım da öyle (bkz. [Büyük adımlar](#büyük-adımlar)). Back son 500 kaydı tutar, daha eskileri silinir.

`← Back` geçmişin son kaydını geri alır: register'lar, bellek, portlar ve kartın aygıtları o kayıttan önceki hallerine döner. `Fwd →`, Back'in geri aldığı bir adımı yeniden yapar; bu yüzden Fwd ancak Back'ten sonra çalışır. İlk programda son Step'ten sonra Back, `INT 28H`'den önceye döner. Back'in ipucu kaç adım geri alınabileceğini ve sonuncusunun ne olduğunu söyler, örneğin `(3 steps to undo; the last is a Step)`. Fwd'nin ipucu kaç adımın yeniden yapılabileceğini ve sıradakinin ne olduğunu söyler.

Run programı, bir şey onu durdurana kadar komut komut çalıştırır. Çalışırken düğmenin adı Pause olur, durum etiketi de RUNNING gösterir. Düğmelerin yanındaki hız menüsü ne kadar hızlı çalışacağını belirler: 5, 20, 100 ya da 500 Hz, ya da Max. Burada Hz, saniyedeki komut sayısıdır. Varsayılan olan 20 Hz'te Run saniyede yaklaşık 20 komut çalıştırır; böylece programı editörde izleyebilirsiniz. Max komutları 500'lük gruplar halinde, tarayıcının yetişebildiği kadar hızlı çalıştırır.

Run şu yollardan biriyle durur, durum etiketi de ne olduğunu gösterir:

- Program `INT 28H` `EXIT` ile ya da `HLT` ile biter. Durum etiketi HALTED gösterir, durum çubuğu da kaç komut çalıştığını söyler, örneğin `HALT. 5 instr.` Timer açıkken `HLT` bunun yerine timer'ın interrupt'ını bekleyebilir (bkz. [Model ve basitleştirmeler](#model-ve-basitleştirmeler)).
- Program bir breakpoint'e gelir (bkz. [Breakpoint'ler](#breakpointler)). Durum etiketi READY gösterir, durum çubuğunda `Breakpoint: line n` yazar.
- Pause'a basarsınız. Durum etiketi READY gösterir.
- Bir komut hata verir: sıfıra bölme, sığmayan bir bölüm ya da bilinmeyen bir opcode. Durum etiketi ERROR gösterir. Simülatör INT 0'a gitmez.

Lab programlarının çoğu gibi döngüyle biten bir program, siz Pause'a basana kadar çalışır. HALTED ya da ERROR'dan sonra Step ve Run bir şey yapmaz: yeniden başlamak için Reset'e, geri gitmek için `← Back`'e basın. Durum çubuğu son mesajı gösterir. Konan bir breakpoint'in ya da Translate to ASM'in mesajı gibi sayı içeren bir mesaj, çubuğa sığan en uzun biçimiyle gösterilir. Mesaj kesilmiş ya da kısaltılmışsa tamamını okumak için üzerine gelin.

Run sırasında editör satırı izler; 100 Hz ve üstünde saniyede en çok beş kez kayar. Editörü kendiniz kaydırırsanız ya da editörde bir tuşa basarsanız görünüm, Run, Step, Back ya da Fwd'ye basana ya da yeni bir Assemble veya Reset başarılı olana kadar olduğu yerde kalır. Run geçmişte tek kayıttır: Run'dan sonra Back, Run'ın başladığı yere döner (bkz. [Simülatör nasıl çalışıyor](#simülatör-nasıl-çalışıyor)). MUART timer'ını ya da `WTNMS`'yi kullanan bir program Max'tan düşük bir hızda çalışırken durum çubuğunda `Tip: use Max speed (this program uses the MUART timer)` ya da `WTNMS` yazar. MUART timer'ı çalışan komutları sayar, her 50 komutta bir tık. `WTNMS` beklemesi gerçek zamandır, ama çevresindeki komutlar seçili hızda çalışır; bu yüzden böyle programlar düşük hızlarda dakikalar sürer.

Reset programı, sayfa yeni açılmış gibi baştan başlatır. Editördeki metni yeniden assemble eder, yani son Assemble'dan beri yaptığınız değişiklikler de sayılır. Çalışan bir Run'ı da durdurur; klavye kuyruğunu, timer'ı ve bekleyen interrupt'ları temizler, piezoyu susturur. Her Assemble gibi Timer 1'i durdurur, bekleyen interrupt'ı siler, motorun disk encoder'ını ve ADC'yi sayfa yeni açılmış gibi başa alır. Import da byte'larını yüklemeden önce aynısını yapar. Böylece Reset'ten sonra bir program, kendinden önce ne çalışmış olursa olsun, sayfa yeni açılmış gibi çalışır.

Editördeki metin assemble edilemezse Reset eski programı yerinde, duraklatılmış olarak bırakır: sesi ve beklemesi bir sonraki Run ya da Step'te sürer. Açık dosya yokken assemble edilecek metin de yoktur. Reset o zaman bellekteki programı yüklendiği gibi baştan başlatır: son Assemble'ın ya da son Import'un byte'ları yerine döner, çalışan bir Run da yukarıdaki gibi durur.

#### Breakpoint'ler

Breakpoint, bir satır numarasına konan bir işarettir. Run o satırdaki komutu çalıştırmadan önce durur, durum çubuğunda da `Breakpoint: line n` yazar. Oradan devam etmek için Run'a, yalnız o satırı çalıştırmak için Step'e basın. Breakpoint koymak ya da kaldırmak için satır numarasına tıklayın. Numara mor bir işaret alır.

Editörde `F9` ya da command palette'teki Toggle Breakpoint on This Line aynı işi imlecin satırında yapar. Durum çubuğu sonra satırı ve dosyada kaç breakpoint olduğunu söyler, örneğin `Breakpoint on line 12 set (5 in all).`; pencere darsa daha kısa söyler. İpucu hepsini sıralar, ekran okuyucu da listeyi okur (satır numaralarını okuyamaz).

Run, öndeki sekme hangisi olursa olsun, assemble edilen dosyanın breakpoint'lerinde durur. Bir Run'ın durduğu breakpoint'ten başlayan Run orada yeniden durmaz; böylece bir breakpoint'ten Run ile devam edilir. Alınan bir interrupt kendi başına bir adımdır; bu yüzden bir interrupt handler'ının ilk satırındaki breakpoint, handler'a interrupt'la giren bir Run'ı durdurur. Komut olmayan bir satırdaki breakpoint Run'ı hiç durdurmaz.

Her dosyanın breakpoint'leri kendisinindir ve sayfa yenilenince geri gelir. Nerede saklandıkları ve metni düzenlerken satırlarını nasıl izledikleri [Breakpoint'ler: ayrıntılar](#breakpointler-ayrıntılar) bölümünde.

#### Büyük adımlar

Step'in yanındaki `▾` büyük adımların menüsünü açar:

| Madde | Tuş | Ne yapar |
|---|---|---|
| Step over | `F10` | işaretli satırdaki `CALL`'u dönene kadar çalıştırır |
| Step out | `Shift+F11` | programın içinde bulunduğu `CALL` dönene kadar çalıştırır |
| Back out | | programın içinde bulunduğu `CALL`'dan önceye döner |
| Next iteration | | programın içinde bulunduğu döngüyü bir tur çalıştırır |
| To the loop's end | | o döngünün kalanını çalıştırır |

`F11` Step'tir. Mac'te bu tuşlara `Fn` ile basılır.

Step over, Step out, Next iteration ve To the loop's end, Run gibi, geçmişte tek kayıttır: tek Back bütün adımı geri alır. Current instruction sonra adımın neyi değiştirdiğini ve kaç komut çalıştırdığını söyler. Bu adımlar hız ayarı ne olursa olsun tam hızda çalışır. Breakpoint'te, `HLT`'de ve Pause'da dururlar.

<img src="screenshots/step-over.png" width="420" alt="subroutine-demo.asm'nin CALL ADD_NUMS satırında Step over'dan sonra Debug paneli. Current instruction kutusunda RET, sonra RET → 0103, sonra üç satır: Step over: 4 instructions; AX:0000→0030 | IP:0100→0103 | PF:0→1; Below SP: 2 bytes pushed and popped again. Altında AX 0030, SP yine FFF0, IP 0103.">

Aşağıdaki örnekler bu programı kullanır. DELAY bir yordamdır (procedure: `CALL` ile çağrılan, `RET` ile dönen kod). `RET` programı `CALL`'dan sonraki satıra geri götürür. Burada DELAY, CX'i 3'ten 0'a sayar.

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        CALL DELAY
        MOV  AH,EXIT
        INT  28H
DELAY:  MOV  CX,3
D1:     LOOP D1
        RET
```

Assemble'dan sonra editör 3. satırı, `CALL DELAY`'i işaretler. Step over bütün DELAY yordamını, içindeki döngüyle birlikte çalıştırır ve `CALL`'dan sonraki satır olan 4. satırda durur. Current instruction `Step over: 6 instructions` der. Hiçbir şey çağırmayan bir satırda Step over, Step ile aynıdır. Programın kendisinin karşıladığı bir `INT`'te ve alınmak üzere olan bir interrupt'ta Step over, onların `IRET`'ine kadar çalışır. `INT 28H`, Step over için de tek komuttur.

Step out, Step ile bir yordama girdikten sonrası içindir. Yeniden Assemble edin ve 3. satırda Step'e basın: program DELAY'e girer, editör 6. satırı işaretler. İki kez daha Step'e basın: editör 7. satırı işaretler, CX 2'dir. Şimdi Step out DELAY'in kalanını çalıştırır ve `CALL`'dan sonraki 4. satırda durur. Current instruction `Step out: 3 instructions` der. Step out, Step ile girdiğiniz bir interrupt handler'ında da aynı biçimde çalışır. Program bir yordamın ya da handler'ın içinde değilse Step out bunu söyler ve bir şey yapmaz.

Back out ters yöne gider. DELAY'e yukarıdaki gibi yeniden girin: 3. satırda Step, sonra iki Step daha. Back out `CALL`'dan önceye döner: editör yine 3. satırı işaretler, durum çubuğunda `Back out: 3 steps back, to before the CALL at line 3.` yazar. Back out gerektiği kadar Back yapar; bu yüzden `Fwd →` adımları yeniden tek tek getirir. Back out, Step ile girdiğiniz bir interrupt için de aynı biçimde çalışır. Back out geçmişe kayıt eklemez, yalnız geri gider.

Birkaç seyrek durumda Back out tam `CALL`'dan öncesine dönemez. Burada açık `CALL`, henüz dönmemiş bir `CALL` demektir; simülatör bunların son 1.000'ini tutar.

- `CALL`, Back'in tuttuğu 500 adımdan daha eskiyse Back out en eski adıma gider ve bunu söyler.
- Bir Step over ya da bir Run `CALL`'a dıştaki bir `CALL`'dan önce başlayıp girdiyse tek Back o adımın tamamını geri alır. Back out o zaman döndüğü dıştaki `CALL`'u söyler.
- O adım başka bir yerde, örneğin o zamandan beri dönmüş bir yordamda başladıysa, ya da dıştaki `CALL` simülatörün tuttuğu 1.000 açık `CALL`'dan daha eskiyse, Back out onun yerine adımın başladığı satırı söyler.

#### Döngüler

Next iteration ve To the loop's end için bir döngü gerekir. Geri sıçrama, kendi satırına ya da daha önceki bir satıra giden bir koşullu sıçrama, `JMP`, `LOOP`, `LOOPZ`, `LOOPNZ` ya da `JCXZ`'dir. Döngü, programın sıçramanın hedefinden yine sıçramaya gelirken geçtiği satırlardır. Şu döngüyü düşünün:

```asm
        MOV  CX,3
TOP:    ADD  AL,2
        INC  BX
        LOOP TOP
```

Döngü `TOP`'tan `LOOP TOP`'a kadarki üç satırdır. Sıradaki satır döngünün içindeyken döngünün satır numaralarının sağında yeşil bir çizgi olur. Böylece Next iteration'ın ve To the loop's end'in neyi çalıştıracağını görürsünüz. Bir döngü başka bir döngünün içindeyse çizgi, sıradaki satırı saran en içteki döngüyü işaretler. Burada çizgi ilk Step'ten sonra, program CX = 3 iken `TOP`'tayken görünür. AL ve BX, her Assemble'dan sonra olduğu gibi 0'dır.

Next iteration döngüyü bir tur çalıştırır. Program döngünün ilk satırına, burada `TOP`'a, geri gelince durur. Ondan sonra AL 2, BX 1, CX 2'dir. Döngü tur sırasında biterse Next iteration döngüden sonraki satırda durur ve bunu söyler.

To the loop's end döngünün kalanını çalıştırır ve döngüden sonraki satırda durur. CX = 3 iken `TOP`'tan başlarsa `LOOP TOP`'tan sonraki satırda AL = 6, BX = 3 ve CX = 0 ile durur.

İkisi de, Step over gibi, geçmişte tek kayıttır. Aynı satıra geri dönen birkaç sıçrama tek döngüdür. Döngünün içindeki bir `CALL` ya da interrupt bütün olarak çalışır; çağırdığı yordam döngünün parçası değildir. Döngünün başka bir yere sıçrayıp oradan yine döngüye döndüğü kod ise döngünün parçasıdır. Programın oradan sıçramaya hiç geri gelmediği bir koda, örneğin `HLT` ile biten bir hata yordamına geri sıçramak döngü kurmaz. İçe aktarılmış bir programda döngü yoktur.

#### Bir adım erken durduğunda

Bazen bir yordam çağrıldığı yere dönmez. O zaman Step over ve Step out yordamın gittiği yerde durur, nedenini de durum çubuğu söyler. En sık neden `POP`'suz kalmış bir `PUSH`'tur:

```asm
        ORG  100H
        MOV  AX,5
        CALL F
        HLT
F:      PUSH AX
        RET
```

Burada `RET` dönüş adresini değil, `PUSH AX`'in yığında (stack) bıraktığı 0005'i alır. Durum çubuğu şunu yazar: `RET at line 6 went to 0005, not back after the CALL at line 3 (line 4): the stack had 2 bytes more than the CALL left on it (a PUSH without its POP?).`

Step over ve Step out üç durumda daha mesajla durur:

- Bir interrupt handler'ı `RET` ile ya da bir yordam `IRET` ile biter.
- Bir dönüş adresi bir `RET` olmadan yığından kalkar (bir `POP`, `ADD SP` ya da `MOV SP` ile), ya da `SS` değişir.
- Bir yordam, örneğin bir tuşu beklediği için, 5.000.000 komut boyunca dönmez. Mesaj, yordam bir port okuyorsa o portu söyler.

Bazı döngülerin çıkışı yoktur: içlerindeki hiçbir sıçrama dışarı gitmez, satırlarından hiçbiri de `CALL`, `RET`, `IRET`, `HLT` ya da `INT` değildir. Örneğin `HERE: JMP HERE`. To the loop's end bunu hemen söyler. Çıkışı olup onu kullanmayan bir döngü, örneğin bir tuşu ya da bir algılayıcıyı bekleyen, 5.000.000 komuttan sonra durur. Mesaj, döngü bir port okuyorsa o portu söyler. `INT 28H` ile okunan bir tuş port okumaz; mesaj o zaman döngünün bir tuş bekliyor olabileceğini söyler.

#### Bölgeler

Kendi adımlarınızı da işaretleyebilirsiniz. Bölge (region), yorumu `;@step` olan bir satırdan yorumu `;@end` olan bir satıra kadarki satırlardır. Program bir bölgeye geldiğinde Step bütün bölgeyi tek adımda çalıştırır. İşaretler yorum olduğu için Merlin dosyayı aynı biçimde assemble eder.

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        MOV  AL,1
;@step
        ADD  AL,AL         ; AL = 2
        ADD  AL,AL         ; AL = 4
        ADD  AL,AL         ; AL = 8
;@end
        MOV  AH,EXIT
        INT  28H
```

İlk Step `MOV AL,1`'i çalıştırır ve bölgenin ilk satırı olan 5. satırda durur. İkinci Step üç `ADD`'i tek adımda çalıştırır ve 9. satırda durur. AL 8'dir, Current instruction da `Region: 3 instructions` der. Tek Back bütün bölgeyi geri alır.

Step bir bölgeyi, program bölgenin satırlarından çıkana ya da ondan dönene kadar çalıştırır. Bölgenin içindeki bir `CALL` ya da interrupt bütün olarak çalışır. Step over da bir bölgede Step'in yaptığını yapar. Bir bölge başka bir bölgenin içinde başlayamaz; Assemble bunu söyler. Bir bölgenin içine bakmak için satırlarından birine bir breakpoint koyun. Step ya da Run orada durur; oradan sonra Step, program bölgeden çıkana kadar komut komut ilerler.

Bölge sık yapılan bir hatayı da yakalayabilir: çağıranın bir değer tuttuğu register'ı değiştiren bir yordam. PA20 bu hatayı `PUSHA` ve `POPA` ile önler. `;@step`'ten sonra `changes` ve ardından bölgenin neyi değiştirebileceğini yazın. Step bölgeyi çalıştırdıktan sonra durum çubuğu bu listeyi bölgenin gerçekten değiştirdikleriyle karşılaştırır. Bu programda çağıran CX'te sayar, DELAY de CX'te sayar:

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        MOV  CX,3          ; çağıran CX'te sayar
AGAIN:  CALL DELAY
        LOOP AGAIN
        MOV  AH,EXIT
        INT  28H
;@step changes FLAGS
DELAY:  MOV  CX,100        ; DELAY de CX'te sayar
D1:     DEC  CX
        JNZ  D1
        RET
;@end
```

`CALL DELAY`'deki Step, bölgenin ilk satırı olan 9. satırda durur. Sonraki Step bölgeyi çalıştırır, `LOOP AGAIN`'e döner ve durum çubuğu `The region at lines 9–12 changed CX too, which its ;@step line does not list.` der. DELAY CX'i 0 yapmıştır, bu yüzden `LOOP AGAIN` artık 3'e kadar saymaz. DELAY'in ilk komutu `PUSH CX`, `RET`'ten önceki son komutu da `POP CX` olsun. O zaman durum çubuğu, bölgenin yalnız `;@step` satırının saydıklarını değiştirdiğini söyler.

`changes`'ten sonraki liste register'ları (`AX`'in yarısı için `AL`), `FLAGS`'i ve bellekte yerleri tutabilir. Bir yer tek bir byte'tır, örneğin `DS:1000H` ya da `DS:BUF`, ya da birkaç byte'tır, örneğin `DS:1000H..1003H`; boşluksuz yazılır. `changes nothing`, bölgenin hiçbir şeyi değiştirmediğini söyler. Program bölgenin kendi satırlarında biterse (bölgenin çağırdığı bir yordamda değil), durum çubuğu aynı sonucu `HALT. n instr.`'den sonra verir.

Bazı şeyler karşılaştırılmaz: IP; push'ların SP'nin altında bıraktığı byte'lar; bir yordamın kendi değişkenleri için `SUB SP` ve bir sayıyla (`SUB SP,4`) orada açtığı yer; portlar; adım sırasında bir interrupt handler'ının yazdıkları; bölgeden dışarı dönüşten sonra SP; bir de onları yerine koyan `IRET`'ten sonra CS ve FLAGS.

Programın çağrılarını, döngülerini ve bölgelerini izleyen bu adımların ve net etkinin fikri Cyrus Omar'ındır (University of Michigan).

#### Breakpoint'ler: ayrıntılar

Breakpoint `.asm` dosyaları içindir. `.c` ya da `.md` dosyasında ve PATCALLS.INC'te (built-in) tıklama ya da `F9` bunu durum çubuğunda kırmızıyla söyler. Böyle bir dosyada bir breakpoint işareti görürseniz tıklayarak kaldırabilirsiniz.

My files'ta yeniden adlandırma ya da taşıma breakpoint'leri de götürür. Bir kopya aslınınkilerle başlar, asıl dosya da kendininkileri korur: bir örnek düzenlenince oluşan kopya, Make an editable copy ve Duplicate. Yeni bir dosya, silinmiş bir dosyanın adını alsa bile breakpoint'siz başlar; dosya silinince breakpoint'leri de silinir. Stop using the folder onları her dosyanın metniyle birlikte saklar. Klasör bu sekmede ya da başka bir sekmede yeniden bağlanınca, o zamandan beri değişmemiş dosyaya geri gelirler; değişmiş dosya breakpoint'siz başlar. Son değişen 50 dosyanın her birinde en fazla 100 satır saklanır. Tarayıcının deposu doluysa ya da engelliyse editörün üstündeki bir satır bunu bir kez söyler, Watch satırları da saklanamıyorsa onları da sayar; breakpoint'ler sayfa açık kaldıkça durur.

Metin değişince breakpoint kendi satırını izler: yazarken, yapıştırınca, Undo'da, Replace All'da, My files'taki bir dosyanın üstüne Open'da, yeniden Translate to ASM'de (yazdığı dosyada), bağlı klasörden ya da başka bir workbench86 sekmesinden gelen değişiklikte. Üstüne satır eklenir ya da üstünden satır silinirse breakpoint de kayar. Düzenlenen satırdaki breakpoint o satırda kalır, silinen satırdaki gider. Tek değişiklikte yer değiştiren satır, örneğin ters sırayla yapıştırılan iki satır, breakpoint'ini de götürür. Kesip yapıştırmak ise iki değişikliktir; bu yüzden satırı kestiğinizde breakpoint gider. Birkaç satır tek seferde başka satırlarla değiştiyse eskilerin birincisi yenilerin birincisine gider, yeni satır kaldıkça böyle sürer.

Buna yalnızca metin bakar. Bu yüzden üç `NOP` gibi aynı satırlar arasında breakpoint'li olan silinince sonuncusu gitmiş sayılır ve breakpoint kalır. Yanındakinin aynısı olarak yazılan yeni bir satır da o satır sanılabilir; o zaman üstündeki breakpoint o satırın komutunda durur. Undo silinen satırı geri getirir, breakpoint'ini getirmez. Komut olmayan bir satırdaki breakpoint Run'ı hiç durdurmaz. Örneğin bir label'ın satırında `Enter`'a basarsınız, komut alt satıra geçer, breakpoint ise label'ın satırında kalır; o satırda komut yoktur.

İki workbench86 sekmesi bir dosyanın breakpoint'lerini, metnini gösterdikleri gibi aynı gösterir; son yapılan değişiklik geçerlidir. Öbür sekmede breakpoint'ler yeni metin oraya ulaşınca kayar. Bu sekmede kaydedilmemiş yazı varken orada konan bir breakpoint burada o yazının üstüne taşınır. Bir sekmede silinen dosya, açık kaldığı sekmede breakpoint'lerini korur; bir sekmede Stop using the folder onları iki sekme için de saklı tutar.

Assemble edilen dosya Assemble'dan sonra değiştiyse programın satırları her değişiklikte breakpoint'lerle aynı adımlarla kayar. Böylece breakpoint çizildiği satırın komutunda durur: bir satır taşındıktan ya da kopyalandıktan sonra da, silinen ya da kesilen bir satır Undo ile geri geldikten sonra da, değişiklik başka bir workbench86 sekmesinden geldiğinde de. Assemble'dan sonra eklenen bir satırdaki breakpoint bir sonraki Assemble'a kadar hiçbir yerde durmaz. Assemble'dan sonra bir değişiklik olduysa `Breakpoint: line n`'deki n, editörün işaretlediği IP satırı ve bayt sütununun (bkz. [Settings ve kutular](#settings-ve-kutular)) satırları, komutun satırının şimdi bulunduğu yerdir; satır yer değiştirdiyse de öyle. Durduktan sonraki bir düzenleme n'yi günceller; düzenleme satırı sildiyse durum çubuğu bunu söyler.

### Debug paneli

<img src="screenshots/debugger.png" width="420" alt="fibonacci.asm 52 adım çalıştıktan sonra workbench86'nın Debug paneli. En üstte çalıştırma düğmeleri, onların altında Time ve Stopwatch var. Altta kutular kaydırılabilen tek bir sütunda dizili: Cycle ve Instr sayılarıyla Current instruction, general purpose, segment ve control register'lar ile flag'ler, PAT Display, 0080:FFF0'daki stack ve 0080:3000'deki Memory kutusu. Memory kutusunda ilk Fibonacci sayıları 00 01 01 02 03 05 08 0D yazılı. LEDs, Keypad, Execution Trace, Watch ve I/O Log kapalı, en altta düğme olarak duruyor.">

Debug paneli sağdaki sütundur. Çalıştırma çubuğunun altında açılıp kapanan kutulardan oluşan bir sütundur. Bir kutuyu açmak ya da kapatmak için başlığına tıklayın. İlk açılışta yalnız register kutuları açıktır: Current instruction, General purpose registers ve Control. Kapalı bir kutunun başlığı ne tuttuğunu yine söyler: Stack SS:SP'yi, Control set olan bayrakları, Memory gösterdiği adresi.

| Kutu | İçerik |
|---|---|
| Current instruction | Az önce çalışan komut ve ne yaptığının sade bir anlatımı. Altlarında son adımın değiştirdikleri (tablonun altına bakın). Bu kutu katlanamaz |
| General purpose registers | High ve low byte'larıyla AX, BX, CX ve DX, ardından SI, DI, SP ve BP. Değişen register yanıp söner |
| Segment registers | CS, DS, SS, ES |
| Control | IP, hex olarak FLAGS ve CS:IP'nin 20 bitlik fiziksel adresi. Altında OF, DF, IF, TF, SF, ZF, AF, PF, CF bayrakları; set olanlar yanar |
| PAT Display | INT 28H metin çıktısının son 8 karakteri, 7 segment display olarak çizilir |
| LEDs | Applications Module'ün `UPORT1` (90H) ve `UPORT2` (92H) üzerindeki iki LED çubuğu, solda bit 7. Model bir biti çıkış olarak sürüyorsa ve program oraya 1 yazdıysa o LED yanar. Giriş olan bit kesik çizgili bir halka olarak çizilir. Port 1'de `UPORT1CTL`'de 1 olan bitler çıkıştır, Port 2 ise `UMODEREG` 00H iken giriştir. Satırın sonundaki sayı latch'tir, yani porta en son yazılan byte |
| Keypad | 0'dan F'ye tuşlar. Bir tuş, etiketinin ASCII kodunu (harfler büyük) `INT 28H` `GETIN`'in okuduğu klavye kuyruğuna ekler; kuyruk tuşların altında görünür. Clear kuyruğu boşaltır |
| Stack | SS:SP'den yukarı doğru 16 word, SP'deki word işaretli |
| Memory | Hex ve ASCII olarak 64 byte, satır başına 8 byte. `seg:off` ya da 0080 segmentinde bir offset yazıp View'e veya `Enter`'a basın; varsayılan adres 0080:0100. Föydeki yazım da olur: segment register'ı ve isteğe bağlı `H` ile `DS:1000H`, ya da `[1000]`. IP ve SP düğmeleri görünümü CS:IP'ye ya da SS:SP'ye bağlar; View ya da `Enter` bu bağı bırakır ve yazılan adresi gösterir. Değişen byte'lar vurgulanır |
| Execution Trace | Step ile çalışan komutlar ve register değişiklikleri. 500 kayıt tutar, son 80'ini gösterir |
| Watch | En fazla 16 ifade (17.'si eklenmez, durum çubuğu bunu söyler): bir register adı, `0080:1000` gibi hex bir `seg:off`, `DS:1000` ya da `DS:1000H` gibi segment register'ı ve offset, DS içinde `1000` ya da `[1000]` gibi hex bir offset, `[SI]` gibi köşeli parantez içinde bir register ya da bir label (adresi ve CS:label'daki byte gösterilir). Liste sayfa yenilenince geri gelir. Tarayıcının deposu doluysa ya da engelliyse editörün üstündeki bir satır bunu söyler ve liste sayfa açık kaldıkça durur |
| I/O Log | Son 30 IN ve OUT işlemi, üstünde son 60 işlemin zaman şeridi |

Current instruction, geçmişin son adımının değiştirdiklerini gösterir: bir Step'in, bir Run'ın ya da `▾` menüsündeki büyük bir adımın (bkz. [Çalıştırma düğmeleri](#çalıştırma-düğmeleri)). Back out kendi başına bir adım değildir, çünkü yalnız geri gider. Kutuda her değişiklik türü için bir satır vardır:

- değişen her register ve her bayrak ayrı ayrı (`ZF:0→1`);
- belleğe yazılanlar. Yan yana byte'lar tek yerdir (`DS:0300–0363: 100 bytes, all 55H`). ES, DS'den farklıysa bir yer `ES:` adıyla da verilir. Yığına itilen word'ler de gösterilir; bir push'un SP'nin altında bırakıp bir pop'un geri aldığı byte'lar ayrıca sayılır;
- yazılan ve okunan portlar, kaç kez ve son değeriyle (`OUT 90H: 20 times, last 00H`);
- birden çok komutluk bir adımda ya da alınan bir interrupt'ta, kaç komut çalıştığı ve kaç interrupt alındığı.

Yazılıp eski değerine dönen bir byte gösterilmez. Run ya da büyük bir adım sırasında kutu adımı izler. Bir adımı net etkisiyle gösterme fikri Cyrus Omar'ın (University of Michigan).

Bayt sütunu, satır numaralarının yanında her satırın adresini ve byte'larını gösteren bir sütundur. Onu Settings'in View sekmesinde açın (bkz. [Settings ve kutular](#settings-ve-kutular)). Bayt sütunu açıkken Current instruction'da mnemonic'in altında az önce çalışan komutun byte'ları da görünür. Her byte kendi alanının adının altındadır: `ES:` ya da `REP` gibi bir prefix, opcode, ModRM, displacement, immediate. ModRM byte'ı üç parçası halinde bit olarak da, her parçanın ne dediğiyle gösterilir. Bunların hepsinin altında kutu en son uyarıyı ya da notu gösterir (bkz. [Uyarılar](#uyarılar)).

Current instruction başlığındaki Cycle, çalışan komutların sürdüğü 80286 saat çevrimi sayısıdır; Instr ise komut sayısıdır. Kutuların üstündeki Time, Cycle'ın yanında seçilen işlemci saatine (değiştirilmezse 8 MHz) bölünmesi ve buna `WT1MS`, `WTNMS` ve `TONE`'un beklediği sürenin eklenmesiyle bulunur. Çevrim sayıları 80C286 veri sayfasının (Renesas FN2947) gerçek kip sütunundan alınır ve bekleme durumu olmadığını varsayar. Veri sayfası, gerçek programların ortalama yüzde 5 kadar daha uzun sürdüğünü de ekler. Öteki `INT 28H` çağrılarının içindeki kod ve timer'ı bekleyen `HLT` sayılmaz; kartın saati de henüz doğrulanmadı. Back ve Fwd, Cycle ile Time'ı adımla birlikte geri ve ileri alır. Stopwatch, Zero düğmesine basıldığından (ya da Assemble'dan) beri geçen süreyi gösterir. Programın bir bölümünü ölçmek için o bölümden önceki bir breakpoint'te durup Zero'ya basın, sonra bölümden sonraki bir breakpoint'e kadar Run edin. Back ile Zero noktasının öncesine gidilirse kronometre baştan saymaya döner.

### Uyarılar

Program çalışırken simülatör dört durumu Current instruction kutusunun altına yazar. Programı hiçbir zaman durdurmaz; hiçbir register'ı, byte'ı ya da portu değiştirmez. Yalnız komutların kullandığı bellek adreslerine bakar.

| Tür | Ne zaman |
|---|---|
| Warning | `POP`, `RET`, `IRET`, `POPF` ya da `POPA`, hiçbir şeyin push etmediği bir yığın word'ünü alır: fazladan bir `RET` ya da `PUSH`'u olmayan bir `POP` |
| Warning | Program kendi komutlarının üstüne yazar: yığın aşağı doğru koda kadar inmiştir ya da bir işaretçi yanlıştır |
| Warning | Bir komut, programın komutu olmayan bir yerde başlar: program `EXIT` olmadan sonunu geçmiş, verisine girmiş ya da yanlış bir adrese sıçramış veya dönmüştür. Donanım rehberi bunu kartta `ERROR 30`'un (Invalid Opcode) nedeni olarak verir. Çalışma programın dışına çıktığında bir kez yazılır, dışarıda kaldığı her adımda tekrarlanmaz |
| Note | Program hiç yazmadığı ve programın parçası olmayan bir belleği okur. Lab programlarının çoğu bunu bilerek yapar: girdileri `G`'den önce kartta monitörle girilir. Burada o bellek 00 okunur. Her adres için bir kez yazılır. 0080:0000'ın altındaki sistem RAM'i (lab föyündeki bellek haritasında 00000H-007FFH: vektörler ve monitörün verileri) bunun dışındadır |

Kutu en son uyarıyı (uyarı yoksa en son notu), kaynak satırı ve o ana kadarki uyarı ve not sayısıyla birlikte gösterir. Üstüne gelince son birkaçı görünür. Çalışma programın dışındayken yalnız ilk iki tür yazılır ve aynı uyarı bir kez yazılır. Import'tan sonra bir sonraki Assemble'a kadar hiçbir şey yazılmaz. Uyarı, ona yol açan adıma aittir; `← Back` onu adımla birlikte geri alır. 53 örnek programın hiçbiri uyarı vermez; 10'u bellekten okuduğu girdi için bir not alır. `DB` ile byte olarak yazılmış kod veri sayılır, bu yüzden onu çalıştırmak üçüncü uyarıyı verir.

### Program yazmadan önce bilmekte fayda var

- Program 0080:ORG adresine yüklenir. Assemble'dan sonra CS, DS, SS ve ES 0080, SP FFF0, öbür register'lar 0, IP de ilk komutun ORG'udur (`ORG` yoksa 0100H). Byte'ları segmentin sonu olan FFFF'i aşacak bir satır hata verir; FFFF'i aşan bir `ORG` da öyle. Kartta SS ve SP farklıdır; bkz. [Kart notları](#kart-notları).
- Yalın bir label, adresini immediate olarak verir: `MOV AX,TABLE` TABLE'ın adresini yükler. Belleği okumak için `[TABLE]` yazın; `LEA SI,[TABLE]` doğrudur, `LEA SI,TABLE` hata verir.
- Boyutunu belirleyen bir şey taşımayan bellek operandı word sayılır: `MOV [BX],5`, `C7 07 05 00` olarak assemble edilir; `INC [BX]`, `MUL [SI]` ve `SHL [BX],1` de word biçimini kullanır. Byte biçimi için `BYTE PTR` yazın.
- Sayılar ondalık (`100`), `H` son ekli ve rakamla başlayan hex (`0FFH`), en az dört haneli ve `B` son ekli binary (`0101B`, `10110110B`), `O` ya da `Q` son ekli octal ya da tırnak içinde bir karakter (`'A'`; word için `'AB'`) olabilir. Bazı biçimler hex okunur: başında `0` olup devamında rakam gelen bir sayı hex'tir (`0100`, `100H` demektir), `H` eki olmayan hex rakamları da hex'tir (`3F`, `1B`, `FF`). Binary sayının dört hane istemesi bundandır: `11B`, `11BH` okunur; `0011B` yazın. `$`, `DW $` gibi ifadelerin içinde çalışır ama sıçrama hedefi olarak çalışmaz: `JMP $` yerine `HERE: JMP HERE` yazın.
- İfadelerde JavaScript'in operatörleri `+ - * / % & | ^ ~ << >> >>> **`, JavaScript'in öncelik sırasıyla çalışır. `/` JavaScript gibi böler ve sonuç en sonda aşağı yuvarlanır: `7/2` 3'tür ama `7/2*2` 7'dir. MASM operatörleri `MOD`, `SHL`, `SHR`, `AND`, `OR`, `XOR`, `NOT`, `HIGH` ve `LOW` MASM'ın öncelik sırasıyla çalışır: `1 SHL 2 + 1` 5, `1 << 2 + 1` ise 8'dir. `SEG` ve karşılaştırma operatörleri desteklenmez.
- Değerler 16 bittir ve taşınca başa sarar: `-1`, `FFFFH`'tir; `MOV AX,70000` da `1170H` yükler. Bir byte, 16 bitlik biçiminde alt byte'ın üstü `00` ya da `FF` olan değeri alır: `255`, `-1`, `0FFFFH` ve `NOT 80H` sığar; `MOV AL,300`, `DB 300` ve `INT 300` ise hata verir.
- Tanımlı olmayan bir ad hata verir (`Unknown name DELAY`). Bunun tek istisnası `FF` gibi yalnız hex rakamlarından oluşan bir addır: o hex okunur. Adresinin kastedilemeyeceği bir yerde kullanılan yalın label, ne yazılacağını söyleyen bir hata verir: `COLOR DB` ile tanımlanmış bir değişken için `MOV AL,COLOR` (`[COLOR]` yazın), `ADD COUNT,1` ya da `CMP COUNT,0` (`BYTE PTR [COUNT]` yazın).
- Her komut operandlarını denetler: sayısını (`ADD AX,BX,CX` hata verir), boyutlarını (`ADD AL,BX`, `MOV AL,WORD PTR [BX]`), `ADD`, `CMP`, `TEST` gibi komutlarda ilk operandın register ya da bellek olmasını (`ADD 5,6`), adresteki register'ları (`[BX+BP]` ve `[SI+DI]` hata verir), shift sayısını (1, `CL` ya da bir sayı) ve `IN` ile `OUT`'un register'ını (`AL` ya da `AX`; port 255'e kadar bir sayı ya da `DX`).
- Bir label iki kez tanımlanabilir: sıçrama, kendinden önceki en yakın tanıma gider. Adı bir `PATCALLS.INC` sabitiyle aynı olan bir label (`EXIT:` gibi) bütün programda o sabitin yerini alır.
- `B` ya da `W` olmadan `MOVS`, `STOS`, `LODS`, `CMPS` ve `SCAS` ile `SEG`, bu assembler'ın komut olarak almadığı MASM kelimeleridir. `MOVSB` ya da `MOVSW` (öbürleri için de böyle) yazın; `SEG` yerine programın segment'ini, `0080H`'yi yazın. Editörde bu kelimeler komut yerinde renklendirilmez; üzerlerine gelince yerine ne yazılacağı görünür. Başka yerde assembler da editör de onları ad sayar: `MOVS:` label'ı, `MOVS EQU 6` ya da `MOVS ORG 0100H` adı ve `JMP MOVS`. Operand'daki `SEG` de kabul edilmez; bir sıçramanın, çağrının ya da döngünün hedefinin tamamı olması dışında.
- `SHL AL,4` gibi 1'den farklı bir sayıyla shift ve rotate, sayıyı bir byte olarak taşıyan 80186 biçimine (`C0`/`C1`) assemble edilir. `IMUL BX,CX,10` ve `IMUL BX,10` (yani `IMUL BX,BX,10`) de 80186 biçimlerine (`69`/`6B`) assemble edilir. Kartın 80286'sı bunları çalıştırır. Sabitsiz `IMUL BX,CX` bir 80386 komutudur ve hata verir.
- Koşullu sıçramalar, `JCXZ` ve `LOOP` ailesi yalnızca short'tur; menzil dışındaki bir hedef hata verir (`Branch too far`). `JMP` short ya da near biçimini kendisi seçer, `CALL` near'dır.

### Settings ve kutular

Sayfa ilk açılışta koyu temadadır. Üst çubuktaki ⋮ menüsünün Theme maddesi o anki temanın adını (Dark ya da Light) yazar ve öbür temaya geçirir. Seçim hatırlanır.

Sağdaki kutular başlıklarına tıklanınca ya da başlıkta `Enter` veya `Space`'e basınca açılıp kapanır. İlk açılışta register kutuları açıktır (Current instruction, General purpose registers ve bayraklarıyla birlikte Control), öbür kutular kapalıdır. Hangi kutuyu açıp kapattığınızı tarayıcı hatırlar. Kapalı bir kutunun başlığı panelin altındaki bir sıraya geçer, böylece açık kutular üstte bir arada durur. Açılan kutu kendi yerine döner.

Üst çubuktaki Settings düğmesi dört sekmeli bir pencere açar:

- General: tema, How to use sayfasının dili ve Time için işlemci saati. ⋮ menüsünün Theme maddesi, How to use'un TR | EN düğmesi ve Time'ın yanındaki saat listesi aynı seçimlerdir.
- View: yazarken denetim (açık ya da kapalı); bayt sütunu; Memory ve Stack kutularının belleği nasıl gösterdiği ve Memory kutusunun her Step'in yazdığını gösterip göstermediği (aşağıda); kapalı kutuların nerede durduğu (alttaki sırada ya da kendi yerinde); kutuları ilk açılıştaki gibi açan bir düğme. Bayt sütunu satır numaralarının yanındadır. Her satırın son Assemble'daki adresini ve byte'larını, yalnız assemble edilen sekmede gösterir. Açıkken Current instruction son komutun byte'larını da alanlarına ayırır.
- Ports: bkz. [Portlar ve çevre birimleri](#portlar-ve-çevre-birimleri).
- Export / Import: bkz. [Dışa ve içe aktarma](#dışa-ve-içe-aktarma).

View sekmesinin Memory ve Stack seçimleri:

- Memory ya 64 byte'lık dökümü ya da programın verisini gösterir: programın tanımladığı veriyi label'ının adıyla (`ARRAY 0080:0114 01 02 03 ...`) ve programın 0080 segmentinde yazdığı öbür byte'ları, yığın hariç. Programın verisi seçiliyken kutunun üstündeki Program ve All düğmeleri ikisi arasında geçer.
- Stack ya SP'den yukarı word'leri ya da işaretli bir görünümü gösterir: SP'nin altındaki dört boş word, SP ve 0080:FFF0'dan beri push edilen word'ler.
- Memory'nin yanındaki ikinci seçim What a Step wrote'tur; ilk açılışta hidden'dır. Onu shown yapınca, bir Step'ten sonra Memory kutusu adımın yazdığı byte'ları işaretler. Byte'lar görünmüyorsa, kutu IP'yi ya da SP'yi izlemiyor ve View ile seçilmiş bir adresi göstermiyorsa, onlara gider. Kutunun altındaki satır oraya ne gittiğini ve hangi adres register'ları üzerinden gittiğini söyler: `Last step: AL → DS:1006 (BX+SI+4), was 00, now 34`. Register kutuları aynı register'ları işaretler: değerin register'ı mor, adres register'ları mavi. Dökümde SI, DI, BX, BP ve SP'nin gösterdiği byte'ların üstünde de adları yazar. Back'ten sonra satır bir önceki adımı, Fwd'den sonra yeniden yapılan adımı, bir Run'dan sonra da Run'ın kaç byte'ı nereye yazdığını söyler. Komuttan önce alınan bir interrupt'ın da kendi satırı vardır: `the interrupt pushed FLAGS, CS and IP → SS:FFEA (SP), 6 bytes`. Satır register'ları söyleyemediğinde, örneğin komut kendi byte'larının üstüne yazdıysa, adımın kaç byte'ı nereye yazdığını söyler. Satırdaki adrese (`DS:1006`) tıklanınca o yer dökümde görünür.

Her seçim hatırlanır. Hiçbiri yapılmadıysa sayfada bayt sütunu ve bir Step'in yazdığını söyleyen satır yoktur, Memory kutusu dökümü, Stack kutusu da listeyi gösterir. General ve View ne assembler'ı ne de simülatörü değiştirir. Ports sekmesindeki Write ve Import ise simülatörü değiştirir.

### Explorer ve dosyalar

Explorer soldaki sütundur. Üstünde New, Open ve Download düğmeleri var. Klasörleri sırasıyla My files, assignments, demos, hardware, scripts ve languages. My files sizin dosyalarınızı tutar, sonraki dört klasör örnek programları tutar (bkz. [Örnek program kümesi](#örnek-program-kümesi)). `languages` klasöründe sekiz yerleşik örnek var: `c/led_blink.c`, `python/counter.py`, `go/chase.go`, `java/blink.java`, `cpp/counter.cpp` ve `asm/` altında `led_blink.asm`, `knight_rider.asm` ile `fibonacci.asm`. Translate to ASM ilk dosyayı yazdığında `generated` adında bir klasör belirir.

New bir ad sorar ve dosyayı My files içinde oluşturur. Uzantısız bir ad bir `.asm` dosyası yapar; bu dosya `ORG 0100H` ve `INCLUDE PATCALLS.INC` satırlarıyla başlar. Başka uzantılı bir dosya boş başlar.

Open, bilgisayarınızdan 1 MB'a kadar `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyalarını alır ve My files'a koyar. Bir örnek programla ya da `languages` örneğiyle aynı adı taşıyan dosya (`Fibonacci`, `fibonacci.asm`), örneğin kopyası gibi, sonuna `-2` eklenerek girer; böylece örnek kendi adını korur. Open bir programın byte'larını, yani bir `.hex` ya da `.bin` dosyasını da alır ve Import gibi belleğe yükler (bkz. [Dışa ve içe aktarma](#dışa-ve-içe-aktarma)). Bunlar My files'a girmez; My files'ta bir klasörün Open file here… komutu da onları almaz. Download, `Ctrl+S` ya da `Cmd+S` açık dosyayı kendi adıyla kaydeder; Windows'ta satır sonları CRLF olur.

Örnek programlar ve `languages` örnekleri yeniden adlandırılamaz, silinemez, değişmez de. Birinde ilk değişikliği yaptığınızda o sekme My files'ta bir kopyaya dönüşür. Kopya örnek dosyanın adını alır, durum çubuğu da bu adı yazar: PA01'i düzenlerseniz `pa01-subtract-byte.asm` olur. O adda bir dosya zaten varsa sonuna `-2`, `-3` eklenir; Fibonacci demosu, `languages` altında `fibonacci.asm` olduğu için `fibonacci-2.asm` olur. Yaptığınız değişiklik, imlecin yeri ve geri alma geçmişi kopyaya geçer; örnek dosyanın kendisi olduğu gibi kalır. Make an editable copy ise hiçbir şey değiştirmeden My files'a `my-<dosya adı>` adında bir kopya koyar.

Fareyle bir satırın üzerine gelince düğmeler çıkar: kendi dosyalarınızda Rename ve Delete, örneklerde Make an editable copy, ikisinde de Download. Bağlam menüsünü açmak için bir dosyaya, bir klasöre, ağacın boş bir yerine ya da bir sekmeye sağ tıklayın. Bir örnek klasörünün menüsü yalnız klasörleri açar, kapatır, toplar ya da genişletir. Sekme menüsünde Close, Close others, Close all, Copy path, Download ve Duplicate ya da Make an editable copy bulunur. Sekmedeki nokta, dosyanın açıldığından ya da indirildiğinden beri değiştiğini gösterir.

My files'ta klasör açılabilir. Açmak için My files'a, ağacın boş bir yerine ya da klasörlerinizden birine sağ tıklayın ve New folder'ı seçin. New ya da Rename kutusuna bir yol da yazabilirsiniz: `lab3/odev1` yazmak `lab3` klasörünü ve içinde `odev1.asm` dosyasını açar. New kutusuna `lab7/` yazmak yalnız klasörü açar; bir dosyanın Rename kutusuna yazmak dosyayı o klasöre taşır. Bir klasörün menüsündeki New file here, New kutusunu o klasörün yolu yazılı olarak açar.

#### My files klasörleri: ayrıntılar

Klasörler önce gelir; adlarına göre, sayılar da sırasıyla dizilir (`lab2`, `lab10`'dan önce). Satırda ve sekmede dosyanın adı, ipucunda yolu görünür. Aynı adlı iki sekme açıksa klasörleri de yazılır.

Windows ve macOS'taki gibi büyük-küçük harf başka bir ad yapmaz. `LAB3/x.asm`, `lab3`'e girer; New ve Rename kutusu `odev.asm`'nin yanında `Odev.asm`'yi kabul etmez; Open da böyle bir adı o dosya olarak alır. Windows'taki gibi `ı`, `I` ve `i` tek harf sayılır. Burada `İ` da öyle sayılır, bu yüzden Windows'un ya da bir Mac'in alacağı bir ad reddedilebilir.

Kutu, bir zip'in Windows'a taşıyamayacağı adları kabul etmez: `: * ? " < > |`, `CON`, `NUL` ve öbür aygıt adları, nokta ile başlayan ya da biten bir ad, `.` ve `..`. İç içe 8'den fazla klasörü, 100 karakterden uzun bir adı (eklediği `.asm` ile birlikte) ve 240 karakterden uzun bir yolu da kabul etmez. Nedenini de söyler.

Bir klasörün menüsünde New file here, New folder, Open file here…, Rename (F2), Delete (Del) ve Download as zip var. Fareyle satırının üzerine gelince Rename ve Delete düğmeleri çıkar. ContextMenu tuşu ya da Shift+F10 bir satırın ya da bir sekmenin menüsünü klavyeyle açar; zip düğmesinde Enter da onun menüsünü açar.

Bir klasörü yeniden adlandırmak içindekileri taşır; Rename kutusunda dosya adının önündeki klasörleri değiştirmek de öyle. Açık sekmeler değişiklikleri, imleci ve geri alma geçmişiyle birlikte yeni adı izler, kodun yanında tutulan `.md` de öyle. Bir klasöre taşınan dosya orada görünür, satırı da odakta kalır. Eski bir sürümden kalmış, adları yalnız büyük-küçük harfle ayrılan iki dosya yine açılır. İki dosyayı aynı ada düşürecek bir taşıma (yalnız büyük-küçük harfi farklı iki ad ya da eski bir sürümün yazdığı adlar) reddedilir; durum çubuğu iki dosyayı da yazar.

My files'ta bir klasör olunca satırları sürükleyebilirsiniz de: bir klasörün üstüne, bir dosyanın üstüne (o dosyanın klasörüne) ya da My files'ın üstüne (en üste). Sürükleme kendi grubunda kalır (My files, In this browser, `generated`). Bir klasör kendi içine girmez; alınmış bir ad da değiştirilmez, reddedilir. Sürüklerken kapalı bir klasörün üstünde biraz beklerseniz klasör açılır.

İçinde dosya olan bir klasörü silmek bir pencere açar. Pencere kaç dosya olduğunu söyler ve önce onları zip olarak indirmeyi önerir. Boş bir klasör için yalnız onay sorulur. My files'ta hiç klasör yoksa Explorer My files'ı tek bir liste olarak gösterir.

### Tarayıcıda saklanan dosyalar

Sayfa dosyalarınızı tarayıcının kendi deposunda (IndexedDB) saklar: My files'ı klasörleriyle birlikte, `generated` klasörünü, açık sekmeleri, etkin sekmeyi ve imlecin yerini. Sayfa yenilense de, tarayıcı kapatılıp yeniden açılsa da hepsi geri gelir. Basılacak bir düğme yok. Değişiklik, yazmayı bıraktıktan 300 ms sonra, yazmaya devam ederken de en geç 2 saniyede bir kaydedilir; sekme arka plana geçince ya da kapanınca hemen yazılır. Sayfa yenilenirken ya da kapanırken son değişiklikler tarayıcının `localStorage`'ına da yazılır; tarayıcı sayfayı depo onları almadan kapatırsa, sayfa bir sonraki açılışta onları oradan alır. Bir klasör, son dosyası gittikten sonra da siz silene kadar kalır: boş klasörler dosyaların yanında ayrı bir listede durur. Tema ve panel genişlikleri de hatırlanır; her dosyanın breakpoint'leri ve Watch listesi `localStorage`'da saklanır.

Bunun kapsamadığı durumlar:

- Dosyalar yalnızca bu bilgisayardaki bu tarayıcıda durur. Başka bir tarayıcı ya da bilgisayar onları görmez. Her site kendi dosyalarını tutar: canlı site, `http://localhost:8000` ve `file://` ile açılan bir kopya dosyalarını paylaşmaz. Aynı sitenin farklı yollarındaki iki workbench86 kopyası ise aynı dosyaları görür.
- Gizli pencere dosyaları pencere kapanana kadar tutar. Tarayıcının site verilerini silerseniz dosyalar da silinir; disk dolmak üzereyken tarayıcı da onları kendiliğinden silebilir. Sayfa, dosyaları silmemesini tarayıcıdan bir kez ister (`navigator.storage.persist()`). Chrome ve Safari buna kendileri karar verir, Firefox size sorabilir.
- Safari'yi yedi gün kullanıp bu arada workbench86'yı hiç açmazsanız Safari dosyaları siler. Safari kullanıyorsanız dosyalarınızın zip yedeğini alın (bkz. [Zip yedeği](#zip-yedeği)).
- Ortak kullanılan bir bilgisayarda, aynı tarayıcıda workbench86'yı açan bir sonraki kişi dosyalarınızı görür. Kalkmadan önce gerekenleri indirin, gerisini My files'tan silin.
- İki workbench86 sekmesi aynı dosyaları kullanır, ikisinde de bunu söyleyen bir not çıkar. Bir sekmede değişen dosya öbür sekmede de değişir. İki sekme aynı dosyayı aşağı yukarı aynı anda değiştirirse iki metin de kaybolmaz: ikinci kaydedilen, sonuna `-2` eklenmiş yeni bir ada geçer ve editörün üstündeki bir not bunu söyler. Ayrıntılar [Eski sürümler ve iki sekme](#eski-sürümler-ve-iki-sekme) bölümünde.

Tarayıcı sayfaya hiç depo vermezse (site verileri engelliyse, bazı gizli pencerelerde) ya da depo çalışırken bozulursa (örneğin disk dolunca) sayfa dosyaları yalnız kendi belleğinde tutar. Sayfa yenilenince dosyalar gider, bir örnekte yapılan değişiklik o sekmede kalır, değiştirilmiş bir örneği kapatırken de sayfa onay ister. Editörün üstündeki bir satır bunu bir kez söyler. Depo 3 saniye içinde cevap vermezse, örneğin yeni açılmış yavaş bir bilgisayarda, sayfa depodan vazgeçmez. Kayıtlı dosyalarınız olmadan açılır, bunu söyler, depo cevap verince de dosyaları My files'a geri getirir. Bu arada açtığınız dosyalar yerinde kalır ve o andan sonra onlar da saklanır. Depoda daha yeni bir workbench86'nın dosyaları varsa o satır sayfayı yenilemenizi ister.

Dosyaları tarayıcıdan çıkarmak için indirin: açık dosya için Download ya da `Ctrl+S`, hepsi için Download all as zip.

#### Eski sürümler ve iki sekme

İki workbench86 sekmesi dosyaları paylaşır:

- Bir sekmede değişen dosya öbür sekmede de değişir; o sekmede de değiştirildiyse orada olduğu gibi kalır.
- Açık sekmeler de ortaktır; sayfa yenilenince en son kaydeden sekmenin sekmeleri açılır.
- Bir sekmede açılan, yeniden adlandırılan ya da silinen klasör öbür sekmede de görünür.
- Bir sekmede taşınan dosya (yeniden adlandırılan ya da klasörüyle taşınan), My files'ta, `generated`'da ya da bağlı bir klasörde, öbür sekmede de taşınır; açık sekmesi de değişiklikleriyle birlikte yeni adı izler. Öbür sekmede taşınmayı duymadan yapılan bir değişiklik yeni ada gider. Dosya orada da değiştiyse iki metin de kalır, bir not bunu söyler.
- Öbür sekmenin taşıdığı bir dosyanın ya da klasörün açık Rename kutusu kapanır ve nedenini söyler.
- Bir sekmede silinen dosya öbür sekmede açıksa orada açık kalır. Bir not bunu söyler, bir değişiklik de dosyayı geri getirir.
- Adları yalnız büyük-küçük harfle ya da aksanların yazılışıyla ayrılan klasörler tek klasör olur. Bu, iki sekme onları aynı anda açtığında ya da eski bir sürümden kaldıklarında olur. Klasörün adı, tarayıcıda saklanan klasör listesinde önce nasıl geçiyorsa öyle yazılır; böylece bir sekmedeki yeniden adlandırma öbüründe de kalır. Listede yoksa dosyalarının çoğu nasıl yazıyorsa öyle yazılır. Adı orada alınmış bir dosyaya `-2` eklenir, not da onu adıyla söyler.
- Bir sekmede konan ya da kaldırılan breakpoint, aynı dosyada öbür sekmede de hemen görünür. Bir dosya için en son yapılan değişiklik geçerlidir. `-2` eklenerek yeni bir ada geçen dosya breakpoint'lerin bir kopyasını alır, ilk addaki dosya da onları korur.
- Watch listesi her sekmenin kendisinindir; sayfa yenilenince en son değişen liste geri gelir.

Eski bir sürüm de (örneğin bu sayfanın yanındaki tarihli kopya) bu dosyaları açar. Klasördeki bir dosyayı düz listesinde tam yoluyla, `lab3/odev1.asm` olarak gösterir. Dosyayı açabilir, değiştirebilir, yeniden adlandırabilir ve silebilir. Boş klasörleri göstermez, onlara dokunmaz da; onun zip'i dosyayı `lab3_odev1.asm` olarak yazar. Bu sürümün yanında açık duran eski sürüm sekmesi, bu sürümün taşıdığı bir dosyayı değiştirebilir. O zaman eski adı yeniden yazar: değişiklik o adla, taşınan dosyanın yanında kalır, bir not da bunu söyler. Eski sekmeyi yenileyin ya da kapatın.

### My files bir klasörde (Chrome ve Edge)

Chrome ve Edge'de My files bilgisayarınızdaki bir klasör olabilir; programlarınız da orada sıradan dosyalar olarak durur. Klasörü seçmek için fareyle My files satırının üzerine gelin (ya da klavyeyle o satıra gidin) ve klasör düğmesine basın. Explorer'a sağ tıklayıp Use a folder on this computer…'ı da seçebilirsiniz. Sonra bir klasör seçin ve sayfanın dosyaları düzenlemesine izin verin. Satırda o zaman `My files · <klasör adı>` yazar. Klasördeki `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyaları, içindeki klasörlerle birlikte, 4 kat derinliğe kadar listelenir. Tarayıcıda saklanan dosyalar da Explorer'da My files'tan sonra gelen In this browser klasöründe görünmeye devam eder.

Klasördeki bazı şeyler listeye girmez; bir sınıra gelindiyse bir not bunu söyler: gizli dosya ve klasörler (adı nokta ile başlayanlar, örneğin `.git`), 1 MB'tan büyük dosyalar ve ilk 300 dosyadan, 200 klasörden ya da bakılan 3.000 kayıttan sonrası. Böylece yanlışlıkla büyük bir klasör seçilse de sayfa kilitlenmez. Adını New kutusunun kabul etmeyeceği bir klasör (`aux`, `v1.`) dosyalarıyla birlikte dışarıda kalır, not onun adını da yazar.

`Ctrl+S` açık dosyayı klasöre, oradaki kendi klasörüne yazar; o klasör yoksa açar. Başka bir dosyada `Ctrl+S` dosyayı indirir. Klasöre bundan başka yalnız Rename yazar (dosyayı başka bir klasöre de taşıyabilir, sürüklemek de öyle) ve New folder, o da boş klasörü orada hemen açar. Değişiklikleriniz siz klasöre kaydedene kadar tarayıcıda tutulur, sayfa yenilense de kaybolmaz. Sekmedeki ya da satırdaki nokta "klasöre henüz kaydedilmedi" demektir. New, Open, Duplicate, değiştirilen bir örnek ve Load files from a zip dosyalarını klasörün listesine ekler; bunlar diske `Ctrl+S` ile yazılır. Klasördeki bir dosyanın Delete düğmesi yoktur: dosyayı Explorer'da ya da Finder'da silin, My files da ona uyar. İçindeki bir klasörü yeniden adlandırmak, taşımak ya da silmek için de öyle.

Sayfa, penceresine her dönüldüğünde klasörü yeniden okur. Yalnızca klasörde değişen bir dosyada yeni metin görünür, yalnızca burada değişen dosya kaydedilmemiş olarak kalır. İki yerde de değişen bir dosyada buradaki metin korunur. Editörün üstündeki bir not bunu söyler, `Ctrl+S` de klasördeki kopyanın üstüne yazmadan önce sorar. Sayfanın bilmediği bir dosyanın üstüne kaydederken de sorar. Kayıt dosyanın satır sonlarını ve UTF-8 BOM'unu korur. UTF-8 olmayan bir dosya Windows-1254 (Türkçe Windows) olarak okunur ve yine öyle yazılır; yeni bir dosya da Windows'ta CRLF satır sonlarıyla yazılır.

Sayfa klasörü hatırlar. Bir sonraki açılışta, Chrome sorduğunda her ziyarette izin vermeyi (Allow on every visit) seçtiyseniz kendiliğinden yeniden bağlanır. Seçmediyseniz My files dosyaların son kopyalarını ve bir Reconnect düğmesini gösterir, `Ctrl+S` de izin ister. Klasör bulunamazsa (örneğin USB bellek takılı değilse) düğmede Try again yazar. Read the folder again ve Stop using this folder, My files satırında ve sağ tık menüsünde bulunur. Klasörü bıraktığınızda klasörün kendisine dokunulmaz; klasöre kaydedilmemiş değişiklikleri olan dosyalar My files'ta tarayıcı dosyası olarak kalır.

Firefox ve Safari'de File System Access API yok. Klasör ayrıca yukarıdaki tarayıcı deposuna da ihtiyaç duyar. İkisinden biri yoksa klasör düğmesi görünmez.

Aynı klasörü kullanan eski bir sürüm yalnız klasörün kendisini okur. İçindeki klasörlerin dosyalarını listesinden ve tarayıcıdaki kopyalarından çıkarır, diskteki dosyalara dokunmaz. Klasöre kaydedilmemiş değişikliği olan bir dosya metnini korur, onun `Ctrl+S`'i ise bir şey yazmadan hata verir. Bu sürüme dönünce dosyalar yeniden okunur; iki yerde de değişen bir dosya bunu bir kez söyler.

### Zip yedeği

My files satırında, fareyle üzerine gelince çıkan zip düğmesi iki işlem sunar. İkisi Explorer'ın sağ tık menüsünde ve command palette'te de var ve her tarayıcıda çalışır:

- Download all as zip, bütün dosyalarınızı Explorer'daki klasörleri ve kendi klasörleriyle birlikte `workbench86-files.zip` adıyla indirir: `My files/lab3/odev1.asm`, `generated/`, kullanılan bir klasör varsa da onun adı ve `In this browser/`. Bir klasörün kendi menüsünde de Download as zip var; yalnız o klasörü `<klasör>.zip` olarak indirir.
- Load files from a zip…, zip'teki `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` ve `.md` dosyalarını klasörleriyle birlikte My files'a koyar ve ilkini açar. Bir yedek geldiği yere döner; aynı zip'i iki kez yüklemek bir şey eklemez.

Dosyalarınızı başka bir bilgisayara taşımak ya da tarayıcıyı temizlemeden önce bir kopyasını almak için kullanın.

#### Zip ayrıntıları

Download all as zip:

- Boş bir klasör zip'te ayrı bir klasör kaydıdır; böylece zip açılınca her şey Explorer'daki gibi çıkar.
- Dosyalar sıkıştırılmadan, UTF-8 olarak, Windows'ta CRLF satır sonlarıyla yazılır.
- Eski bir sürümün Windows'un açamayacağı ya da uzantısı olmayan bir adı, Load files from a zip'in geri verdiği gibi yazılır (`aux.asm`, `aux_.asm`; `x.`, `x.asm` olarak). Değişmesi gerekmeyen bir ad önce korunur; büyük-küçük harf ne olursa olsun o adı alacak başka bir dosyanın sonuna `-2`, `-3` eklenir.
- Tarayıcı dosya saklayamıyorsa değiştirilen örnekler `edited examples/` altına girer.
- Bir klasörün kendi zip'i tekrar yüklenince, adı ne olursa olsun, yine o klasör olarak gelir.

Load files from a zip:

- Baştaki `My files/` ya da `In this browser/` atılır; böylece bir yedek geldiği yere döner. Yedekteki `generated/` altındaki çevrilmiş dosyalar My files'ın en üstüne konur, `edited examples/` ise My files'ta klasör olur.
- My files'ta olan bir klasör, adının büyük-küçük harfi ne olursa olsun, dosyaları alır. Boş klasörler de gelir; yalnız bilgisayarınızdaki bir klasöre gelmez, orada dosyalar `Ctrl+S`'i bekler.
- Kökten başlayan ya da `..` içeren bir yol yüklenmez.
- Windows'un kabul etmediği bir adda, dosyanın ya da içinde olduğu bir klasörün adında, Windows'un kabul etmediği kısmın yerine `_` gelir: `aux.asm`, `aux_.asm` olur; `lab3/aux/x.asm`, `lab3/aux_` klasörüne girer. İç içe 8'den fazla klasördeki bir dosya kendi adıyla en üste konur. Editörün üstündeki not yeni yolları yazar: ilk üçünü ve kaç tane daha olduğunu.
- Adı, büyük-küçük harf ne olursa olsun, alınmış bir dosyanın sonuna `-2`, `-3` eklenir; durum çubuğu da yeni adların ilk üçünü aynı biçimde yazar.
- My files'ta aynı metinle zaten duran bir dosya tekrar eklenmez: aynı yolda (büyük-küçük harf ne olursa olsun), alacağı `-2`'li adda ya da Download all as zip'in o dosyaya verdiği adda. Bu yüzden aynı zip'i iki kez yüklemek bir şey eklemez; bir yedeği geldiği tarayıcıya geri yüklemek de.
- Windows Explorer'ın (Türkçe dosya adları dahil), Mac'te Finder'ın Sıkıştır komutunun ve `zip` aracının yaptığı zip'ler yüklenir.
- Bir zip'ten en fazla 300 dosya, dosya başına en fazla 1 MB alınır; 64 MB'tan büyük bir zip hiç okunmaz. Sayfa neyi dışarıda bıraktığını söyler.

### Markdown dosyaları

Bir `.md` dosyası kod olarak değil, belge olarak açılır: başlıklar, listeler, tablolar, kod blokları, alıntılar, kalın ve eğik yazı ve bağlantılar biçimlenir; üstüne yazılamaz. İlk kullanımı bir ödevdir: hoca içinde `odev.md` (görev) ve bir iskelet `.asm` olan bir zip dağıtır, Load files from a zip ikisini de My files'a koyar. Edit as text dosyayı editörde gösterir, Preview belgeye geri döner. Keep beside the code, başka bir sekme açıkken belgeyi editörün sağındaki bir bölmede tutar; bölmenin × düğmesi bölmeyi kapatır. `.md` dosyası assemble edilmez.

Dosyadaki hiçbir şey çalışmaz: HTML ve betikler metin olarak görünür, yalnız `http` ve `https` adresleri (yeni sekmede açılan) bağlantı olur, resimler yüklenmez, yerlerinde alt metinleri yazar. Okuyucu `app/render/markdown.js`'tir, kütüphane kullanmaz.

### Dışa ve içe aktarma

Settings'in Export / Import sekmesi programı, 0080 segmentindeki simülatör belleğinin `addr: bb bb ...` biçiminde bir dökümü olarak gösterir: satırda 8 byte, satırlar 8'in katı bir adresten başlar. Dökümden önce, programın nereden başladığını söyleyen `; start 0300` gibi bir satır vardır. Döküm programın kodunu ve verisini, en küçük adresinden en büyüğüne kadar kapsar; kodun ardındaki bir tablo ya da ayrı bir veri `ORG`'u da içindedir. Import'tan sonra içe aktarılan byte'ları kapsar; dökümün üstündeki satır hangisi olduğunu söyler. Tamamı sıfır olan satırlar atlanır, programın başladığı satır dışında; böylece bu metnin Import'u aynı byte'ları ve aynı başlangıcı verir. Copy dökümü panoya kopyalar. Download dökümü `workbench86_program.hex` adıyla kaydeder; dosyada Intel HEX değil, bu sade döküm vardır.

Import bir programı kaynağı olmadan belleğe koyar. Metni satır satır okur; üç tür satır önemlidir, en küçüğünden başlayarak:

1. **Satır**, en çok dört hex haneli bir adres, iki nokta üst üste ve iki hex haneli byte'lardır. `0100: B8 34 12`, 0100'e B8, 0101'e 34, 0102'ye 12 koyar. Satırın sonunda yorum olabilir (`0100: B8 34 12 ; MOV AX,1234H`). İki kez verilen bir yerde son verilen byte kalır.
2. **Başlangıç satırı** programın nereden başladığını söyler: `; start`, bir boşluk ve en çok dört hex hane, `; start 0300` gibi. `// start 0300` da aynıdır; sonunda yorum da olabilir. Başlangıç satırı yoksa program, 0100'e byte geldiyse 0100'den, gelmediyse en küçük adresli satırından başlar.
3. **Geri kalan her satır** atlanır: boş satır, yorum, düz yazı.

Yani bu metin, 0300'den başlayan üç byte'lık bir programdır:

```text
; start 0300
0300: B0 01 F4
```

Import Intel HEX kayıtlarını da, kendi başlangıç kaydıyla birlikte okur. Boş satırlar ve yorumlar dışındaki ilk satırı bir kayıt olan metin, ya da hiç satırı olmayıp o satırı iki nokta üst üste ile başlayan metin, Intel HEX olarak okunur. Adreslerinin nasıl okunduğu [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#import-and-export) dosyasında.

Metin yapıştırılabilir ya da en çok 1 MB'lık bir `.hex` veya `.txt` dosyasından gelebilir. Browse en çok 65.280 byte'lık bir `.bin` dosyası da alır ve onu 0080:0100'den başlayarak olduğu gibi yükler. Görünmeyen bir karakter, örneğin bir PDF'ten ya da bir sohbetten kopyalanan sıfır genişlikli boşluk, boşluk olarak okunur.

Import, Assemble gibi Run'ı durdurur, belleği temizler; register'ları, portları, kutuları ve geçmişi baştan başlatır. Editörün üstündeki bir not kaç byte'ın hangi dosyadan geldiğini ve programın nereden başladığını söyler. Durum çubuğu da bunu, başlangıç önde olmak üzere söyler (`Start 0300: imported 18 bytes from prog.hex.`). Ekran okuyucu notun söylediği her şeyi duyar: durum çubuğundan ve görünmeyen ikinci bir canlı bölgeden.

Editördeki metin ve breakpoint'leri içe aktarılan byte'lara uygulanmaz; `F9` de bir breakpoint'in Assemble ya da Reset'ten sonra geçerli olacağını söyler. Assemble, Reset, bir örneğe tıklamak ya da Upload and Run, editördeki program assemble edilebiliyorsa içe aktarılan byte'ların yerine onu koyar; not da içe aktarılan programın gittiğini söyler.

Bir sorun varsa hiçbir şey yüklenmez. Pencere (Open'da durum çubuğu) sorunu ve satırını söyler:

- başka biçimde bir byte ya da adres (`0100H:`, `O100:`);
- iki nokta üst üstesi olmayan ya da onun yerinde başka bir işaret olan bir satır (`0100 B8 34 12`, `0100. B8 34 12`), içinde bir yazım hatası daha olsa da (`8 B8 34 12`, `0100 B8 34 O2`);
- FFFF'i aşan bir satır ya da kayıt, ya da checksum'ı yanlış bir kayıt;
- başka biçimde bir başlangıç satırı (`; start 0300H`, `; start: 0300`, `; start O300`, `; start at 0300`);
- okunamayan bir dosya.

Bir yorum başlangıç satırına benzeyebilir. `start` ile ve ardından bir adresle başlayan bir yorum satırı, örneğin `; start: 0300` ya da `; start at 0300`, başlangıç satırı sayılır. O zaman satır `; start 0300` biçiminde olmalıdır, yoksa Import reddedilir. `start` ve üç ya da daha çok basamaklı bir sayıyla başlayan bir yorum (`; start 8086 code`) da reddedilir. Bu yüzden böyle bir yorumu başka bir kelimeyle başlatın. `; start of the table` gibi yorumlar yorum olarak kalır. Kuralların tamamı, bütün işaretler ve kelimeler, bir de tek bir yazım hatası yüzünden reddedilen satırlar [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#import-and-export) dosyasında.

## Kart

Hedef donanım, LJ Technical Systems'in DIGIAC 2000 Microprocessor Training System eğitim seti, daha doğrusu setin 80286 CPU kartı. Laboratuvarda bu karta "PAT" deniyor. Bu, üreticinin verdiği bir ürün adı değil, Hacettepe Üniversitesi'nde kullanılan yerel bir ad. Kart, Hacettepe Üniversitesi Bilgisayar Mühendisliği'nde BBM436 Mikroişlemciler Laboratuvarı dersinde ve İstanbul Teknik Üniversitesi'nde kullanılıyor.

Set modüler. Kasada CPU kartı ile keypad ve display modülü durur. Çevre birimleri (peripheral) ise Applications Module'dedir: LED'ler, optik disk encoder'ı olan bir DC motor, bir potansiyometre, ADC ve DAC, ultrasonik verici ve alıcı, optik bağlantı (optical link) ve bir piezo buzzer.

Bu karta program, kartla birlikte gelen komut satırı assembler'ı Merlin ile yazılır. Programı yazar, assemble eder ve byte'ları kartın ROM monitörü aracılığıyla belleğe yerleştirirsiniz. `PATCALLS.INC` ve INT 28H çağrıları da bu monitörden gelir. Merlin makinenin içini göstermez: program çalışırken register ya da bellek göstergesi yok, bir şeyi kaçırdığınızda bir komut geri gitmenin yolu yok. Önünüzde fiziksel bir kart yokken hiçbir şeyi deneyemezsiniz; pratikte bu, lab saatini beklemek demek.

workbench86 bu iş akışını değiştirmiyor, etrafına tam bir IDE kuruyor. Ne kartın ne de Merlin'in kurallarının yerini alıyor. `INCLUDE PATCALLS.INC` ile yazılmış bir program burada da olduğu gibi assemble olur, yani mevcut ders materyali değişmeden kullanılabilir. Simülatörün çalıştırdığı byte'lar, yüklemenin karta gönderdiği byte'larla aynıdır; bu yüzden bir programı donanıma gitmeden önce simülatörde doğru hale getirebilirsiniz.

## Dersler

Dersler, How to use sayfasının okunan değil yapılan halidir ve slaytların sırasını izler; sonlarına üç ders daha eklenmiştir. On yedi ders var; bir ders yalnız kendinden öncekilerin verdiklerini kullanır:

1. Step ve Back: iki sayıyı toplayan iki satırlık bir programla simülatör, editör, AL ve Debug paneli.
2. Assemble: makine kodunun ne olduğu, içindeki A'dan F'ye rakamlar, aynı programda bir değişiklik, durum çubuğu ve Explorer.
3. Run ve hızı: `JMP` ile başa dönen üç satırlık bir programla Run, Pause, hız, Max, onu gerektiren programlar ve Reset.
4. Hatalar: bir label'ı bilerek yanlış yazar, işaretli satırı, Problems'ı ve Assemble'ın kırmızı şeridini görür, hatayı düzeltirsiniz. Ardından `Ctrl+Enter` ve `Ctrl+tık`.
5. Current instruction ve IP: toplayıp başa dönen üç satırlık bir programla son Step'in ne yaptığı ve neyi değiştirdiği, sıradaki instruction'ın makine kodundaki yeri, hex ve sonundaki `H`, Memory bölümü ve Fwd.
6. Step'in menüsü: toplamayı bir `CALL`'da, bir loop içinde yapan bir programla Step out, Back out, Step over ve Next iteration.
7. Explorer ve kaydetme: beş örnek klasörü, `hardware` klasöründen bir örnek, ilk değişiklikte oluşan kopyası, dosyalarınızın nerede durduğu, Download, Open ve New. Bu derste program çalışmaz.
8. Seri iletim ve RS-232: bit nedir ve kaç eder, seri ve paralel iletim, TX, RX ve GND, baud. Bu ders baştan sona çizimdir; dördünde Gönder'e basar, bitlerin gidişini izlersiniz.
9. Frame: bir harf telden nasıl gider; start bit, data bitler ve stop bitler, 8N2'nin anlamı, ne kadar sürdüğü ve RS-232 voltajları. Sekizinci ders gibi baştan sona çizimdir.
10. Device ve PAT:: çevirici ve sürücüsü, port listesi, Terminal, PAT RESET ve kartın istemi. Kart gerekmez: çizimde bir kart bağlarsınız, gerçek düğmelerin yeri de sayfada gösterilir.
11. Upload and Run: tek basışın ne yaptığı, yeni `PAT:`, segment ve offset, `C` ve `G` komutları, tek tek giden byte'lar, üç sonuç ve her yüklemeden önce neden PAT RESET'e basıldığı. Kart burada da çizimdedir.
12. Error U01 ve ERROR 30: meşgul bir karta yükleme ve çıkış yolu, sayfanın her adımda ne kadar beklediği ve hangi kodla durduğu, `ORG`, elle yazılan komut, `ERROR 30`'un anlamı ve sayfanın eski kopyası.
13. Kart modu ve hata kodları: kilitlenen Debug paneli ve Simulate anyway, sol alttaki durum yazısı, kodların beş harfi ve Copy ile hata bildirmek.
14. Önce simülatör, sonra kart: sayfadan karta giden yolun tamamı, kart yokken ve kartın başında yapılacaklar, yalnız kartta olanlar ve derslerde öğrenilenlerin listesi.
15. Kendi adımınız: `;@step` ve `;@end`; Step ve Back'in tek adımda geçtiği bölüm.
16. Kesmeler, çizimlerle: kesme nedir, handler ve `IRET`, timer, `STI` ve `CLI`, `INT` ve numarası, yerlerin listesi (vector table), kesmede Step ve Step over, listedeki yerde kod yoksa `ERROR 30`.
17. Tuşlar: `INT 28H` ile tuş isteyen bir program, `0EH`'nin başındaki 0, Keypad bölümü ve Queue'su, tuşun AL'ye gelen kodu ve AH'de programı bitiren sayı.

Ders sayfanın kendisinde, gerçek düğmelerle yürür. Bir balon tek bir şey söyler, yanındaki sarı halka da yerini gösterir: bir düğme, programın bir satırı, AL'deki sayı ya da sayfanın bir bölümü. Bazı adımlarda balonda bir çizim vardır; bir `JMP`, `CALL` ya da `RET`'in nereye gittiğini de programın yanındaki bir ok gösterir. Sayfanın geri kalanı soluklaşır ama çalışmaya devam eder. Yapılacak bir iş varsa, yaptığınızda balon yeşile döner ve ne olduğunu söyler. Bir satır çalışınca sayısı satırdan AL'ye uçar. Programı değiştirdiğinizde balon, metninizi işlemcideki kopyanın yanında gösterir. Dar ekranda balon, üst çubuğun altında bir şerittir. Sonraki düğmesi sıradaki adıma geçirir. Önceki, yaptığınız bir adımı yeniden okumanız için getirir: programınız yerinde kalır, sayfa o zamandan beri değiştiyse balon bunu söyler, Sonraki sizi kaldığınız adıma döndürür. Her adım tek bir yeni şey verir ve yalnız önceki adımların verdiklerini kullanır.

- Dersler karşılama ekranından, üst çubuktaki ⋮ menüsünde How to use'dan ve command palette'ten açılır: bitirmediğiniz ilk ders, hepsi bittiyse birincisi gelir. İlk adımda başlık bir listedir; başka bir dersi oradan seçersiniz. Son adımına geldiğiniz derslerin başında ✓ vardır. Bu bilgi tarayıcıda saklanır. Bir dersin son adımında sonraki derse geçen bir düğme vardır. × dersi istediğiniz an kapatır; ders her zaman 1. adımdan başlar.
- İlk adımdaki TR ya da EN düğmesi dersin dilini değiştirir. How to use sayfası da aynı seçimi kullanır.
- Ders sizin yerinize hiçbir şeye basmaz. Programı (`first-lesson.asm`, `second-lesson.asm`, `third-lesson.asm`, `fourth-lesson.asm`, `fifth-lesson.asm` ya da `sixth-lesson.asm`) Explorer'da listelenmeyen bir örnektir; bu yüzden değişikliğiniz, her örnekte olduğu gibi, My files'taki bir kopyaya gider. Yedinci ders Explorer'daki `hw-led-all-on.asm` ile yapılır.
- Run gibi başka bir düğmeye basarsanız balon sizi hangi düğmenin geri getireceğini söyler. Başka bir dosya açarsanız balon bekler; Aç düğmesi dersin programını geri getirir. Bir adıma gereken Debug paneli ya da Explorer gizliyse halka, onu gösteren üst çubuk düğmesini işaretler.
- Kart bağlıyken simülatör durur; ders de siz Disconnect'e ya da Simulate anyway'e basana kadar bekler.

## How to use sayfası

![How to use sayfasının ilk slaytı. Sayfanın üst çubuğunda workbench86'ya dönüş bağlantısı, 1 / 57 slayt sayacı, README ve Hardware guide bağlantıları, Present düğmesi, TR ile EN arasında dil seçimi ve tema düğmesi var. Slaytta başlık, 'An 8086 simulator in the browser, with upload to the DIGIAC 2000 board' satırı, sürümün tarihi ve uygulamanın bir ekran görüntüsü duruyor.](screenshots/howto.png)

Adım adım bir anlatım [howto/](https://natozenbilek.github.io/workbench86/howto/) sayfasında. Uygulamada bir dersin ilk adımındaki Slaytlar bağlantısı bu sayfayı açar; dersler aynı anlatımın sayfa üzerinde yapılan halidir. Sayfada hem Türkçesi hem İngilizcesi olan 57 slayt var: simülatörde çalışma, seri iletişimin temelleri (RS-232, TX ve RX, 9600 8N2), karta yükleme (PAT RESET, yeni bir `PAT:`, 0080 segmentiyle `C` ve `G`), kart modu ve hata kodları.

Sayfa İngilizce açılır; adrese `?lang=tr` ya da `?lang=en` eklenirse o dil açılır. TR | EN düğmesindeki seçim de hatırlanır. Sayfa uygulamanın temasıyla açılır. Slaytlar arasında ok tuşları, Space, Page Up, Page Down, Home ve End ile gezilir. Present (ya da `F`) slaytları tam ekranda tek tek gösterir, `Esc` ile çıkılır. Konuşmacı notları yalnızca Türkçedir ve adreste `?notes` varsa görünür. Ekran görüntülerinde kartın verdiği cevaplar PAT monitörünün bir modelinden alındı; gerçek bir kartta biraz farklı görünebilir.

## Assembler nasıl çalışıyor

Assembler, Intel mnemonic sözdizimini okur ve tek bir düz byte imajı üretir. Label'ların adreslerini, encoding geçişini hiçbir adres kaymayana kadar tekrarlayarak bulur. Böylece bir komutu kısaltan ileri referans yanlış bir offset üretmez, doğru değere oturur. Çoğu program 2 ya da 3 geçiş alır. Binlerce ileri sıçramalı bir program birkaç geçiş daha alabilir. Adresleri bir geçişten ötekine ileri geri giden ya da 100 geçişte oturmayan bir program hata alır.

Directive'ler: `ORG`, `EQU`, `DB`, `DW`, `END` ve `INCLUDE PATCALLS.INC`. `DB` ve `DW` sayı, ifade ve string alır; `?` 0 bırakılan bir byte ya da word, `sayı DUP (liste)` de tekrar demektir ve iç içe yazılabilir. İfadelerde `OFFSET`, konum sayacı `$` ve label'lar ile sabitler üzerinde aritmetik kullanılabilir. Operandlarda `BYTE PTR` ve `WORD PTR` kullanılabilir.

Adresleme modları: register, immediate, doğrudan `[disp16]`, register indirect, based, indexed ve based artı indexed. Hepsine isteğe bağlı olarak bir segment override ve bir boyut niteleyicisi eklenebilir. `[BX+SI+2]` şöyle de yazılabilir: `[BX][SI+2]`, `TABLE[BX][SI]`, `[BX]+2`, override için `[ES:BX]`. Parçalar toplanır.

Assembler tahmin yürütmez: okuyamadığı bir satır, ne yazılması gerektiğini söyleyen bir hata verir. 294 satır biçiminin byte'ları bağımsız bir assembler olan NASM'ın çıktısıyla karşılaştırılıyor (`tests/assembler.test.js`). Program yazarken en önemli kurallar [Program yazmadan önce bilmekte fayda var](#program-yazmadan-önce-bilmekte-fayda-var) bölümünde.

`INCLUDE PATCALLS.INC` port adreslerini ve INT 28H fonksiyon numaralarını sabit olarak tanımlar; böylece programda `OUT 90H, AL` yerine `OUT UPORT1, AL` yazılabilir. Bu dosya assembler'ın içine gömülüdür, diskten okunmaz. Adlar bu satır olmadan da tanımlıdır; satır kabul edilir ama bir şey yapmaz. Başka herhangi bir `INCLUDE` hata verir.

## Simülatör nasıl çalışıyor

CPU modeli, 1 MB'lık bellek imajı ve tam register kümesiyle 8086 real mode'dur. FLAGS, aritmetik komutlardaki AF ve OF dahil doğru hesaplanır. Kartın 80286'sının 8086'dan ayrıldığı üç yerde model 80286'yı izler: shift ve rotate sayacının alt 5 bitini kullanır, `PUSH SP` SP'nin push'tan önceki değerini yığına koyar, `POPF` ve `IRET` de FLAGS'in 12-15. bitlerini 0'da tutar. String komutları `REP`, `REPE`, `REPZ`, `REPNE` ve `REPNZ` ön ekleriyle çalışır. IF set iken interrupt'lar modellenen denetleyiciden alınır.

Geri gitmek yaklaşık değil, birebirdir. Motor her Step'ten önce register'ları, port dizisini, çevre birimlerinin durumunu ve interrupt durumunu bir snapshot'a alır, bellek geri alma günlüğünü de o snapshot'a bağlar. Günlük, bir önceki snapshot'tan bu yana yazılan her adres için ilk yazımdan önce orada duran byte'ı tutar; adres başına tek kayıt vardır. Bu yüzden bir adımı geri almak, bu günlüğü geri yazmak demektir. İleri adım da aynı yolu ters yönde kullanır; bu yüzden bellek iki yönde de byte byte geri gelir. Geçmiş 500 adım tutar; yeni adımlar eklendikçe en eskileri silinir.

Geçmiş, Step ile çalışan her komut için bir kayıt alır. Her Run ve her büyük adım (Step over, bir bölge ve [Çalıştırma düğmeleri](#çalıştırma-düğmeleri) bölümündeki ötekiler) için de bir kayıt alır; yalnız geri giden Back out bunun dışındadır. Run hangi hızda olursa olsun kendi komutlarının her biri için kayıt tutmaz, trace de kaydetmez. Bu yüzden Run'dan sonra `← Back`, Run'ın başladığı yere döner; en az bir komut çalıştıran bir Run, `Fwd →` ile yeniden yapılabilecek adımları da siler. Klavye kuyruğu da ötekilerle birlikte geri ve ileri gider: geri alınan adımın okuduğu tuş yeniden kuyruktadır. Bir adımdan sonra bastığınız tuş, Back'e basınca kuyrukta kalır; `GETIN` tuş bulamadıysa bir tuşa, sonra Back'e, sonra Step'e basın.

### Model ve basitleştirmeler

Simülatör her komutun ne yaptığını modeller, bunu yapan donanımı değil. Bundan çıkanlar:

- **Prefetch kuyruğu ve bus yok.** Her komut çalışırken bellekten okunur. 80286 sonraki byte'ları önceden bir kuyruğa alır. Bu yüzden hemen arkasındaki byte'ları değiştiren bir komut kartta farklı çalışabilir, çünkü orada kuyrukta eski byte'lar olabilir.
- **Cycle ve Time modelin yanında sayılır.** `core/cpu/timing.js` her komutun veri sayfasındaki clock sayısını toplar; wait state yoktur ve komut önceden getirilmiş sayılır. Gerçek programlar ortalama yaklaşık %5 daha uzun sürer (bkz. [Debug paneli](#debug-paneli)).
- **MUART timer'ı komut sayar.** Timer 1 zamanı değil çalışan komutları sayar; bu yüzden Max'ın altında timer programları yavaştır.
- **INT 28H'yi simülatör yapar.** PAT monitörünün kodu bellekte yoktur: her çağrının yaptığını simülatör yapar. Bir çağrının süresi `INT` ve `IRET` olarak sayılır (geri dönmeyen `EXIT` yalnız `INT` olarak), `WT1MS`, `WTNMS` ve `TONE`'un beklemesi eklenir.
- **Interrupt kendi başına bir adımdır.** Bekleyen bir istek varken IF set ve vektörü boş değilse Step handler'a girer ve ilk komutundan önce durur. Current instruction hangi interrupt'ın alındığını söyler, handler'ın ilk komutunu sonraki Step çalıştırır. Run da interrupt'ı aynı biçimde ayrı alır, bu yüzden handler'ın ilk satırındaki bir breakpoint onu durdurur. Interrupt'ın ayrı bir adım olması Cycle ve Instr sayılarını değiştirmez.
- **`HLT` ve timer.** IF set ve timer 1 açıkken, timer 100 sayım içinde sıfıra inecekse ve `INT 25H` vektörü yazılmışsa `HLT` timer interrupt'ını bekler. Sonra handler çalışır ve program `HLT`'den sonra devam eder. Bunun dışındaki her durumda çalışma `HLT`'de durur. Vektör yazılmamışsa kart isteği yine de alır ve vektörde ne varsa oraya atlar; vektör boşsa 0000:0000'a.
- **Panel yalnız bakar.** Kutular, adımın byte'ları ve bir Step'in yazdığını söyleyen satır durumu yalnızca okur; programın yaptığı hiçbir şeyi değiştirmez. Tek istisna Keypad kutusudur: tuşları `GETIN`'in okuduğu kuyruğa gider.

### Desteklenen komutlar

Uygulanmış olanlar:

- Veri taşıma: `MOV`, register'lar arasında ya da bellekle `XCHG`, `PUSH`, `POP`, `PUSHA`, `POPA`, `PUSHF`, `POPF`, `LEA`, `IN`, `OUT`, `XLAT` (ya da `XLATB`), `CBW`, `CWD`, `LAHF`, `SAHF` ve segment register'lar için `PUSH` ile `POP`. `PUSHA` ve `POPA` 80186 ile gelen komutlardır; setin 80286 CPU kartı bunları çalıştırır.
- Aritmetik: `ADD`, `SUB`, `ADC`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `MUL`, tek operandlı ve sabitli (`IMUL BX,CX,10`, bir 80186 biçimi) `IMUL`, `DIV`, `IDIV` ve BCD ile ASCII düzeltme komutları `DAA`, `DAS`, `AAA`, `AAS`, `AAM`, `AAD`.
- Mantık, shift ve rotate: `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`, `SAL`, `SHR`, `SAR`, `ROL`, `ROR`, `RCL`, `RCR`; kaydırma sayısı 1, `CL` ya da bir sayı olur (1'den farklı bir sayı 80186 biçimidir). Simülatör, 80286 gibi sayının alttaki 5 bitini kullanır.
- String komutları: `MOVSB`, `MOVSW`, `STOSB`, `STOSW`, `LODSB`, `LODSW`, `CMPSB`, `CMPSW`, `SCASB` ve `SCASW`, tekrar ön ekleriyle birlikte. `MOVS BYTE PTR [DI],[SI]` gibi operandlı biçimler kabul edilmez.
- Near control flow: bir label'a ya da 16 bitlik bir register'ın veya bellekteki bir word'ün tuttuğu adrese `JMP` ve `CALL` (`JMP BX`, `CALL [BX]`, `CALL TABLE[BX]`), bir label'a `JMP SHORT` (label iki byte'lık sıçramanın erişemeyeceği yerdeyse hata verir), koşullu sıçramalar, `JCXZ`, `LOOP`, `LOOPE`, `LOOPZ`, `LOOPNE`, `LOOPNZ`, `RET`, `RET n`, `INT`, `IRET`. 28H dışındaki her n için `INT n`, vektör kuruluysa interrupt vektör tablosu üzerinden atlar, kurulu değilse bir şey yapmaz.
- Flag control: `CLC`, `STC`, `CMC`, `CLD`, `STD`, `CLI`, `STI`.
- Ön ekler: `LOCK`, sıçrama ve `CALL` dışındaki her komutun önüne yazılır (`LOCK INC BYTE PTR [200H]`); simülatörde tek işlemci olduğu için bir şeyi değiştirmez. `CS:`, `DS:`, `ES:` ve `SS:` segment override'ları operandın içine yazılır: `MOV AL,ES:[BX]`. Komutun önüne yazılırsa (`ES: MOV AL,[BX]`) hata verir.
- Ayrıca `NOP` ve `HLT`.

Uygulanmamış olanlar:

- Far `CALL`, far `JMP` ve far `RET`.
- `LDS`, `LES`, `INTO`, `WAIT` ve `ESC`.
- `PUSHA`, `POPA`, sayıyla shift ve sabitli `IMUL` dışındaki 80186 ve 80286 eklemeleri, örneğin `ENTER`, `LEAVE`, `BOUND` ve immediate ile `PUSH`. Sabitsiz `IMUL BX,CX`, çünkü bir 80386 komutudur.
- Protected mode.
- FPU.

### PAT monitör çağrıları (INT 28H)

`INT 28H`, kartın ROM'undaki program olan PAT monitörünü çağırır. AH hangi servisi istediğinizi söyler. Her servisin, aşağıdaki tablodaki gibi, PATCALLS.INC'te bir numarası ve bir adı vardır. Örneğin bu üç satır PAT Display'e A harfini yazar:

```asm
        MOV  AL,'A'        ; yazılacak karakter
        MOV  AH,WRCHAR     ; AH = 0CH, WRCHAR servisi
        INT  28H
```

Kartta, kart bilgisayara bağlıyken bu metin seri terminale gider (bkz. [Kart notları](#kart-notları)). Simülatörde monitörün kodu bellekte yoktur: her çağrının yaptığını simülatörün kendisi, AH'deki fonksiyon numarasına göre yapar. `USER` 40'a, yani 28H'ye eşit olduğu için `INT USER` de aynı komuttur. `INCLUDE PATCALLS.INC` satırına `Cmd+tık` ya da `Ctrl+tık` bütün adları PATCALLS.INC (built-in) sekmesinde gösterir.

| AH | Ad | Simülatörde |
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

Intel 8256 MUART, 80H ile 9EH arasındaki portlarda modellenmiştir. Interrupt denetleyicisi bunun altında, 40H ve 42H adreslerindedir.

| Port | Sembol | Erişim | İşlev |
|---|---|---|---|
| 40H | `PIC0` | W | Interrupt denetleyicisi komutu. 20H yazmak bekleyen bütün istekleri temizler. |
| 42H | `PIC1` | W | Interrupt denetleyicisi maskesi. Saklanır ama model maskeyi uygulamaz. |
| 80H | `UCRREG1` | W | Control register 1. Timer saat seçimini de tutar; bu değer saklanır ama modelde etkisi yoktur. |
| 82H | `UCRREG2` | W | Control register 2. |
| 84H | `UCRREG3` | W | Control register 3. |
| 86H | `UMODEREG` | R/W | Port 2 modu. 00H ADC girişi, 03H DAC çıkışı. |
| 88H | `UPORT1CTL` | R/W | Port 1 yönü, hat başına bir bit. 1 o hattı çıkış yapar. |
| 8AH | `UIRQEN` | W | IRQ izni. Bit 0 timer 1'i açar. |
| 8CH | `UIRQADR` | R | IRQ onayı. Okumak bekleyen bütün istekleri temizler ve 00H döndürür. |
| 90H | `UPORT1` | R/W | Port 1 verisi. Bit haritası aşağıda. |
| 92H | `UPORT2` | R/W | Port 2 verisi. Yazınca DAC değeri, okuyunca ADC sonucu. |
| 94H | `UTIMER1` | W | Timer 1 sayısı. `UIRQEN` bit 0 set iken bir kez geri sayar; sıfırda durur ve yeniden yazılana kadar öyle kalır. |
| 9EH | `USTATUS` | R | Durum register'ı. Modellenmedi: okuma, oraya en son ne yazıldıysa onu döndürür. |

`PATCALLS.INC` ayrıca 8EH adresinde `URCVBUF`'ı ve 96H, 98H, 9AH, 9CH adreslerinde `UTIMER2`'den `UTIMER5`'e kadar olanları tanımlar. Assembler bu adları kabul eder ve bunlara yapılan yazmalar port dizisine kaydedilir, ama modelde bunlara tepki veren bir şey yoktur.

Settings'in Ports sekmesi bu register'lardan `UCRREG1`'den `USTATUS`'a kadar on tanesini gösterir. Read Current değerleri simülatörden okur, Write da sizin girdiğiniz değerleri simülatöre geri yazar. Sekme yalnızca simülatörü değiştirir; kart bağlıyken bunu söyleyen bir not gösterir.

![workbench86'nın Settings penceresinde Ports sekmesi; yanında General, View ve Export / Import sekmeleri var. MUART port settings başlığının altında simülatörün on MUART register'ı, 80H'deki UCRREG1'den 9EH'deki USTATUS'a kadar, adları ve port adresleriyle listelenmiş, her birinin yanında düzenlenebilir bir byte değeri var. hw-led-all-on.asm'nin kurulum satırları çalıştıktan sonra UCRREG1-UCRREG3, UMODEREG, UPORT1CTL ve UPORT2 FF, diğerleri 00 gösteriyor. Altta Read Current ve Write düğmeleri var. Settings'in Ports sekmesi yalnızca simülatörü değiştirir, kart bağlıyken bunu söyler.](screenshots/hardware.png)

### Port 1 bit atamaları

| Bit | Ad | Süren taraf | İşlev |
|---|---|---|---|
| 0 | `EN` | program | DAC enable, active low. Model bu bite bakmaz; DAC'ı bunun yerine 86H'deki mode register'ı açar. |
| 1 | `WR` | program | ADC başlatma. 1'den 0'a geçiş bir dönüşüm başlatır. |
| 2 | `BSY` | model | ADC meşgul. Dönüşüm başladıktan sonra port 1'in üç okuması boyunca low, sonra high okunur. |
| 3 | `RD` | program | ADC okuma izni, active low. Bu bit low iken port 2 dönüştürülmüş değeri verir. |
| 4 | `DSC` | model | Optik disk encoder darbesi. DAC değeri 10'un üstündeyken port 1 okundukça değişir, DAC değeri büyüdükçe daha sık; böylece program motor turlarını sayabilir. Zamana değil, okumalara bağlıdır. |
| 5 | `PZO` | program | Piezo buzzer. Biti set etmek sabit 1 kHz'lik bir ses başlatır, temizlemek sesi durdurur. |
| 6 | `UTX` | program | Ultrasonik verici tetiği. |
| 7 | `URX` | model | Ultrasonik alıcı. Yalnızca verici açıkken ve menzilde bir nesne varken low okunur, diğer durumlarda high. Modelde menzile hiçbir zaman nesne girmez. |

Port 1 okunurken her bitin nereden alınacağına 88H'deki yön register'ı karar verir. Çıkış olarak işaretli bir bit çıkış latch'inden, yani en son yazılan değerden okunur. Öbür bitler modelin verdiği değeri okur.

### Interrupt'lar

| Kaynak | INT | Vektör adresi |
|---|---|---|
| Harici IR0 | 20H | 0000:0080H |
| Harici IR1 | 21H | 0000:0084H |
| Timer 1 sıfırda, IR2 | 25H | 0000:0094H |
| PAT monitör çağrısı | 28H | 0000:00A0H |

Vektörü hala boş (0000:0000) olan bir istek alınmaz, bekletilir. Kart böyle yapmaz: işlemcisi isteği alır ve vektörde ne varsa oraya atlar. Burada handler sonradan kurulursa bekleyen istek yine karşılanır. Handler'ı olmayan bir istek de handler'ı olan daha düşük numaralı bir isteğin önünü tıkamaz. Böyle bir isteği bekleyecek bir `HLT` çalışmayı durdurur (bkz. [Model ve basitleştirmeler](#model-ve-basitleştirmeler)).

Simülatörde istek üreten tek kaynak timer 1'dir. IR0 ve IR1 tabloda vektörleriyle birlikte yer alıyor ama hiç tetiklenmiyor. INT 28H'yi de simülatör, vektörünü okumadan kendisi karşılıyor. `examples/assignments/pa26-irq2-counter.asm`, harici bir IR2 için INT 22H vektörünü (0000:0088) kurar; simülatör bu isteği de hiç tetiklemez.

### Modellenen çevre birimleri

LED'ler, port 1 ve port 2'de sürülen bit desenleridir; LEDs kutusu bunları çizer. DC motor, mode register'ı 03H iken port 2'ye yazılan DAC değerini alır, encoder'ı da `DSC` hattında darbe üretir. ADC, 00H modunda potansiyometre okumasını port 2'den döndürür. Girişleri değiştirecek bir kontrol yok, bu yüzden girişler sabit kalır: potansiyometreden hep 80H okunur, ultrasonik çiftin önüne hiçbir şey girmez, önü kapanınca ADC okumasını zayıflatacak olan optik bağlantının önü de hiç kapanmaz.

Piezo bir WebAudio osilatörünü sürer; ses, sayfada herhangi bir yere bir kez tıkladıktan sonra gerçekten duyulur. `PZO`'yu set etmek sabit 1 kHz'lik bir ses çalar. Kartta sesin perdesi, `PZO`'nun ses frekansında açılıp kapatılmasından gelir; simülatör bunu yeniden üretmez. Bu yüzden `examples/scripts/` klasöründeki iki şarkı ve org ödevi (pa24) burada doğru duyulmaz. `AH=TONE` ile `INT 28H` BX Hz çalar ve Run sırasında programı CX ms bekletir. Ses `NOTOFF`'a, BX=0 ile `TONE`'a, Reset'e, yeni bir Assemble'a, Import'a, Back'e ya da Fwd'ye kadar sürer. `TONE` ve `NOTOFF` yalnızca simülatörde var: PAT monitöründe bu çağrılar yok, bu yüzden kartta piezo `UPORT1` üzerinden açılıp kapatılır.

Timer 1 zamana göre değil, çalışan her 50 komutta bir azalır ve sıfıra inince IR2'yi tetikler.

Sayfada basılan tuşlar bir kuyruğa girer; `AH=GETIN` ile `INT 28H` tuşları bu kuyruktan alır. Keypad kutusunun tuşları da aynı kuyruğa yazar. Çalışan bir programa tuş vermek için Run'a fareyle basın: odak o zaman sayfada kalır, sonra yazdığınız tuşlar programa gider. `GETIN` kuyruk boşken FFH döndürür. Sayfada basılan her tuş için, saat listesinde de, tek kural geçerli: yazdırılabilir bir ASCII karakteri (20H–7EH) kendi koduyla, Enter 0DH olarak girer. Başka hiçbir şey girmez:

- kontrol karakteri ve DEL (7FH) girmez;
- ASCII dışında bir harf (`ı`, `ş`, `é`, `€`) girmez, çünkü program başka bir byte okurdu;
- Ctrl ya da Cmd basılıyken yazılan hiçbir şey girmez (Ctrl+Enter Assemble'dır). Windows'un Ctrl ile Alt diye bildirdiği AltGr kendi karakterini yazar, Türkçe klavyede `@` gibi;
- Alt+Enter (Mac'te Option+Enter) girmez;
- odak editörde, bir yazı kutusunda ya da hız listesindeyken, ya da bir menü veya pencere açıkken hiçbir şey girmez: tuş onlara gider.

`?` çalışan bir program yokken klavye kısayolları listesini açar; program çalışırken `?` 3FH olarak girer. Odaktaki bir düğmede, bağlantıda ya da dosya ağacının bir satırında Enter ya da Space yalnız ona basar; saat listesinde Space yalnız listeyi açar (harfleri ve Enter girer). Kartın kendi tuş takımının hangi kodları verdiği henüz kaydedilmedi.

Çevre birimlerinin durumu LEDs kutusu, I/O Log ve zaman şeridi, PAT Display kutusu ve Settings'in Ports sekmesi üzerinden okunur. Motor, encoder ve algılayıcılar çizilmez, girişlerin de kontrolü yoktur. Kartta monitör `EXIT`'te MUART portlarını sıfırlar, bu yüzden program bitince LED'ler söner. Simülatör portları olduğu gibi bırakır, bu yüzden LEDs kutusu son deseni göstermeye devam eder.

## Donanım köprüsü

Köprü, assemble edilmiş byte'ları WebSerial üzerinden karta gönderir ve programı orada başlatır. Seri port ayarları 9600 baud, 8 veri biti, parity yok, 2 stop biti.

Üst çubuktaki Device düğmesine basın ve tarayıcının kendi port seçicisinden USB-RS232 çeviricinizin portunu seçin. Düğmenin adı Disconnect olur, durum çubuğunun solundaki nokta yeşile döner, durum çubuğunda `Board connected (9600 8N2)` yazar. Editörün altında terminal açılır ve PAT RESET'e basmanızı ister. Port açılırken DTR ve RTS 100 ms boyunca düşürülüp yeniden yükseltilir; bu, kartı resetlemez. Karttaki PAT RESET'e basın ve terminalde `PAT:` görünmesini bekleyin.

Kart bağlıyken Debug paneli kilitlenir ve panelin üstünde bunu söyleyen bir şerit çıkar. Program kartın kendi işlemcisinde çalışır ve hattan register ya da bellek durumu geri gelmez; bu yüzden panel kartta olanı gösteremez. Step, Back, Fwd, Step'in yanındaki `▾`'nin menüsü, Run, Reset ve hız menüsü kapanır. Çalışan bir simülasyon varsa piezosuyla birlikte durur. Settings'teki Ports sekmesi de MUART register'larının yerine, yalnız simülatörü değiştirdiğini söyleyen bir not gösterir. Durum etiketi BOARD gösterir; yükleme sırasında UPLOADING, `G`'den sonra da kart `PAT:`'a dönene kadar BOARD RUNNING olur. Editör, Assemble ve Explorer çalışmaya devam eder. Simülatörü yeniden kullanmak için Disconnect'e ya da Simulate anyway'e basın. Simulate anyway bağlantıyı kesmez ve kartla ilgili bir iş sürerken reddedilir; bir sonraki Upload paneli yeniden kilitler. Önce simülatörde debug edin, sonra yükleyin.

![Karta bağlı workbench86. Üst çubukta Upload and Run ile Disconnect düğmeleri, durum çubuğunun solunda BOARD ve yeşil bir nokta var. Soluk Debug panelinin üstündeki şerit programın kartta çalıştığını söylüyor ve Simulate anyway seçeneğini veriyor, adım ve çalıştırma düğmeleri pasif. Editörün altındaki terminalde PAT RESET'ten sonra kartın PAT: istemi görünüyor.](screenshots/board-mode.png)

Upload and Run önce editördeki kodu assemble eder, sonra gönderir. Böylece karta, Step ya da Run'ın o arada değiştirdiği bellek değil, ekrandaki kod gider. Açık sekme `.asm` değilse, kod assemble olmuyorsa ya da gönderilecek bir şey yoksa karta hiçbir şey gitmez. Her yüklemeden önce karttaki PAT RESET'e basın: döngüyle biten bir programdan sonra ekranda eski bir `PAT:` olsa bile kart o programı çalıştırmaya devam eder.

Sayfa önce CR LF gönderir ve `PAT:` bekler. İstem gelmezse başka hiçbir şey göndermez. Sonra byte'ları monitörün `C` komutuyla belleğe tek tek yerleştirir ve her byte'tan sonra monitörün istemini bekler. Bellek düzenleme kipinden `ESC` ardından `CR` ile çıkar. Bir programın her `ORG` bloğu ayrı gönderilir (birbirine değen iki blok tek blok olarak gider); böylece birbirinden uzak iki blok arasındaki boş bölge hiç gönderilmez. İlkinden sonraki her bloktan önce 200 ms beklenir. Upload and Run'ın gönderdiği her `C` ve `G` komutu, terminaldeki G ve T düğmelerinin gönderdikleri de 0080 segmentini içerir, örneğin `C 0080:0500`. En sonda `G 0080:` ve ardından ilk komutun ORG'u programı başlatır, sayfa da `PAT:` için 8 saniye bekler. Üç sonuç olabilir:

- `=== SUCCESS ===`: program monitöre döndü (normalde EXIT ile) ve kart yeniden `PAT:`'ta.
- `--- Program is running on the board. Press PAT RESET before the next upload.`: 8 saniye içinde istem gelmedi; döngüyle biten bir programda beklenen budur. Sonradan bir `PAT:` gelene kadar durum etiketi BOARD RUNNING gösterir, `PAT:` gelince terminal `[OK] Board is back at PAT:` yazar.
- `=== FAILED: the board reported ERROR ... ===`: monitör `G`'den sonra bir `ERROR` satırı yazdı, örneğin `ERROR 30` ve bir register dökümü.

Kart yüklemenin ortasında bellek düzenleme kipinden çıkarsa (örneğin PAT RESET'e basıldığı için) yükleme `G` göndermeden durur. Cevap gelmeyen byte'lar byte akışında `[!]` ile işaretlenir, sonunda da kaç tane olduğu yazılır.

![pa02-add-bytes.asm için Upload and Run'dan sonra workbench86. Editörün altındaki terminalde yüklemenin sonu görünüyor: PAT: istemi, karta giden G 0080:0100 komutu ve yankısı, ardından === SUCCESS ===. Durum çubuğu 'Program finished, board back at' ile başlıyor, devamı sığmamış.](screenshots/upload.png)

Bu iki ekran görüntüsünün kart tarafı PAT monitörünün bir modelinden geliyor; gerçek bir kartın yankısı biraz farklı görünebilir.

Seri hattı aynı anda yalnızca bir iş kullanabilir. Yükleme sürerken Upload düğmesi önce `Uploading n/N`, sonra `Waiting for PAT:` gösterir ve basılamaz; ikinci bir Upload, G, T, Send ve Simulate anyway reddedilir. Disconnect her zaman kullanılabilir ve işi hemen durdurur. Bir iş sürerken sayfadan çıkmak isterseniz sayfa önce onay ister.

Sayfanın fark edebildiği her hatanın kısa bir kodu var: terminalde `[Error U01] ...`, durum çubuğunda `Error U01: ...` olarak görünür. C01–C07 bağlantı hataları, U01–U06 ve U09 yükleme hataları, A01–A03 daha hiçbir şey gönderilmeden reddedilen yüklemeler, B01 de karttan gelen bir `ERROR` satırıdır. W01 bir seri hat hatasını (Break, Framing, Parity ya da Overrun) bildirir; sayfa bundan sonra da okumaya devam eder. W02 cevap gelmeyen byte'ları bildirir. Bağlantı koparsa sayfa C04 ile bağlantıyı kapatır. C07, Windows'un Prolific PL2303 çipli bir çeviriciyi açamadığını söyler; sebebi çoğunlukla sürücünün çipi reddetmesidir. W03 bundan önce gelir. Windows'ta Device ile seçilen port Prolific çipli bir çeviriciyse sayfa, bu çipin taklitlerinin Prolific'in yeni sürücüsüyle açılmadığını bir kez söyler. Sonra portu yine de açar, çünkü orijinal bir çip ya da eski sürücüsü kurulu bir çevirici çalışır. Her kodun anlamı ve ne yapılacağı Türkçe olarak [laboratuvar notunda](lab-hizli-kullanim.md#hata-kodları), İngilizce olarak [donanım rehberinde](hardware-guide.md#error-codes) anlatılıyor.

### Seri terminal

Editörün altındaki terminal kart bağlanınca açılır, Disconnect'te kapanır. Yukarıdaki kodların her biri de onu açar. Yalnız U05 açmaz, çünkü Disconnect'e siz basmışsınızdır; A02 de onun yerine Problems'i, yüklemeyi durduran hataların listesini açar. Durum çubuğunun solunda, kart noktasının yanındaki terminal düğmesi terminali istediğiniz an açıp kapatır; kapalıyken de kayıt tutulur. Terminal paneli Problems ile paylaşır. Bağlanmak, U05 ve A02 dışındaki her kodlu mesaj ve Upload and Run terminali öne getirir. Önde Problems varsa terminal düğmesi paneli gizlemez, terminali öne getirir; Disconnect de Problems'i açık bırakır. Problems öndeyken de terminal her şeyi alır, yeni metin gelince sekmesinde bir nokta belirir.

Sayfanın gönderdiği komutlar `TX:` ile, sizin yazdıklarınız `>` ile başlayan satırlarda, kartın cevaplarıyla aynı akışta görünür. Yazdırılamayan byte'lar köşeli parantez içinde gösterilir; form feed `[FF]`, ESC `[1B]` olarak çıkar. Giriş kutusuna yazdığınız, `Enter`'a ya da Send'e basınca sonuna CR LF eklenerek gönderilir. G ve T, `G 0080:` ve `T 0080:` komutlarını son yüklemenin giriş ORG'uyla (henüz yükleme yapılmadıysa son assemble edilen programın ORG'uyla) gönderir, sonra `PAT:` için sırasıyla 8 ve 5 saniyeye kadar bekler. Copy kaydı panoya kopyalar ve başına build sürümünü, tarayıcıyı, son kodu ve son yüklemeyi yazan tek bir satır ekler. Terminal yaklaşık son 6000–8000 karakteri tutar.

### Intel HEX yolu ve test rutinleri

Laboratuvardaki kartlarda birbiriyle uyumsuz iki ROM monitör sürümü var; bu yüzden `L` komutunu kabul eden sürümler için ikinci bir yükleme yolu da bulunuyor. Bu yol `L`, `/t1`, en fazla 32 byte'lık Intel HEX kayıtları ve `G 0100` gönderir. Upload and Run bu yolu hiç kullanmaz. Bu yolun düğmesi yoktur, tarayıcının geliştirici konsolundan çağrılır, `ORG 0100H` varsayar ve kartta denendiğine dair bir kayıt yoktur ([donanım rehberi, bölüm 5](hardware-guide.md#5-the-two-upload-paths-and-how-to-choose)). LED ve display test rutinleri (`testLedAll()`, `probeDisplay()`'den `probeDisplay4()`'e kadar olanlar ve diğerleri) de yalnızca konsoldan çalışır ([bölüm 7](hardware-guide.md#7-verifying-the-link-with-the-probes)). Portları tek tek karta aktaran canlı bir köprü yok: bir programın `IN` ve `OUT` komutları karta ancak yüklenen programın parçası olarak ulaşır.

### Kart notları

Aşağıdakiler Nisan 2026'da gerçek bir kartla yapılan laboratuvar oturumlarında görüldü; ayrıntıları donanım rehberinin 6., 7. ve 9. bölümlerinde:

- Kartta ölçülen değerler: CS = DS = 0080, ama SS = 0F80 ve SP = 0800. Simülatör SS'yi 0080'e, SP'yi FFF0'a ayarlar, bu yüzden yığın farklı davranabilir. Yığına dayanan bir program SS ve SP'yi kendisi ayarlamalı. SS'ye sayı doğrudan yazılamaz, bir register üzerinden yüklenir. Bunlar kartın kendi değerleri olduğu için program sonra ikisinde de aynı çalışır:

  ```asm
          MOV     AX,0F80H
          MOV     SS,AX
          MOV     SP,0800H
  ```

- Monitör EXIT'te MUART portlarını sıfırlar, bu yüzden program çıkınca LED'ler söner. LED'leri yanık tutması gereken bir program döngüyle biter ve PAT RESET ile durdurulur.
- Kart bilgisayara bağlıyken `INT 28H` `WRCHAR` metni 7 segment display'e değil, seri terminale gider.
- `INT 28H` register'ları, özellikle DX'i değiştirebilir. Gerekenleri çağrıdan önce saklayın.
- Keypad ve display denetleyicisinin adresi hala bilinmiyor; dört display test rutininden hiçbiri doğrulanmadı.

Tüm prosedür [docs/hardware-guide.md](hardware-guide.md) dosyasında: gereken çevirici, secure context koşulu, bağlanma sırası, her monitör komutunun ne yaptığı, terminal düğmeleri, kart modu, yükleme adresleri, hat testleri, hata kodları ve bir sorun giderme tablosu. Kart cevap vermediğinde oraya bakın. Rehber İngilizce. Laboratuvar için tek sayfalık Türkçe hızlı kullanım notu [docs/lab-hizli-kullanim.md](lab-hizli-kullanim.md) dosyasındadır.

Yükleme için Chrome ya da Edge kullanın: yükleme orada denendi. Safari karta yükleyemez, Firefox 151 ve sonrası ise denenmedi (bkz. [Tarayıcı desteği](#tarayıcı-desteği)).

## Transpiler

Transpiler küçük C, C++, Python, Java ve Go parçacıklarını assembly'ye çevirir; böylece öğrenci aynı döngüyü iki biçimde de görebilir. Örnekler Explorer'da, `languages` altında. `.c`, `.cpp`, `.py`, `.java` veya `.go` sekmesinde Assemble düğmesinin üstünde Translate to ASM yazar, `Ctrl+Enter` da aynı işi yapar. Sonuç `generated/<ad>.asm` dosyasına yazılır, kendi sekmesinde açılır ve assemble edilir. İkinci çeviri bu dosyanın yerine geçer. Bu adda sizin bir dosyanız, klasörün bir dosyası ya da bir örnek varsa sonuç `<ad>-2.asm` olur; yani `blink.c`'yi çevirmek kendi yazdığınız `blink.asm`'nin üstüne yazmaz.

![languages/go/chase.go üzerinde Translate to ASM'den sonra workbench86. Explorer'da c, python, go, java, cpp ve asm örnekleriyle languages klasörü ve artık chase.asm'yi içeren generated klasörü görünüyor. Editörde chase.go ve chase.asm sekmeleri açık. chase.asm'de çevrilmiş program var: MUART kurulumu, BL'yi UPORT2'ye yazan bir döngü, LOOP ile bekleme ve ROL BL,1. Durum çubuğunda 'Translated → chase.asm & assembled.' yazıyor.](screenshots/transpiler.png)

Transpiler yalnızca `main`'in içini okur: `{`'sinden onu kapatan `}`'ye kadar, Python'da `def main():`'den daha içeride olan satırları. Bir prototip, `main`'in çağrılması ve onu içeren bir yorum ya da string (birkaç satıra yayılan da) `main` değildir; ondan önceki ve sonraki fonksiyonlar okunmaz. Yorumlar, docstring ve `#if 0`'ın dışarıda bıraktığı satırlar kod değildir. `//` C, C++, Java ve Go'da yorum, Python'da tam sayı bölmesidir. Transpiler bir satırı ancak assembly o satırın yaptığını yapacaksa çevirir:

- İlk değer verilen değişken tanımları (`unsigned char val = 0x01`, `val := 0x01` ya da `i = 0` gibi) ve düz atamalar. Değer bir sayı, `'A'` gibi bir karakter ya da başka bir değişkendir, bir cast'in içinde de. Her değişken bir byte'tır; bu yüzden sayı bir byte'a sığmalıdır: -128'den 255'e, `0x00`'dan `0xFF`'ye ya da U+00FF'ye kadar bir karakter. Sığmayan bir sayı, örneğin `300` ya da `0x1234`, dışarıda kalır. C, Java ve Go'nun 8 diye okuduğu `010` gibi sekizlik bir sayı da dışarıda kalır.
- Sonsuz döngüler: `while (1)`, `while (true)`, Python'da `while True:`, Go'da `for {` ve koşulu boş bırakılmış `for (type i = x; ; i++)`.
- `port_init(PORT1, OUTPUT)` ve `port_init(PORT2, OUTPUT)`: `UCRREG1`–`UCRREG3`, `UMODEREG` ve `UPORT1CTL`'ye FFH yazar.
- `outport(PORT1, v)` ve `outport(PORT2, v)`: `UPORT1`'e ve `UPORT2`'ye gider.
- `delay_ms(n)`: bir `LOOP`'u n kere 130 tur döndürür, FFFFH turu aşınca SI'da bir dış sayaçla. Gerçek zamana göre ayarlanmamıştır.
- `x++`, `x--`, `x = x + 1`, `x = x - 1`, n en çok 31 iken `x = x << n` (80286 kaydırma sayısını 32'ye göre alır) ve bir byte'ı döndüren `ROL`'a dönüşen döndürme kalıbı `(x << 1) | (x >> 7)`.

Gerisi `;` ile başlayan bir yorum satırı olur: `a = a * 3` gibi aritmetik, bir fonksiyon çağrısı, başka bir port, `*p = 5`, `#ifdef`'in ya da koşullu bir `#if`'in altındaki bir satır (hangi kısmın derleneceği burada bilinmez) ve bir `if`'in, `else`'in, `switch`'in ya da koşullu bir döngünün gövdesiyle birlikte her satırı.

Durum çubuğu bu yorum satırlarının kaç tane olduğunu ve hangileri olduğunu söyler: `Translated → x.asm & assembled. 2 lines were not translated (lines 4 and 5): they are ; comments in x.asm.` Pencere darsa daha azını söyler, ama sayıyı her zaman söyler; ipucunda tamamı vardır. Değişkenler sırasıyla BL, DL, BH, DH, CL ve CH'de tutulur. Yedinci değişken, onu kullanan satırlarla birlikte dışarıda kalır. Bir gecikme, CL ya da CH'deki değişkeni `PUSH CX` ve `POP CX` ile korur. `main`'i olmayan bir dosya boş bir program verir ve durum çubuğu `Nothing was translated into x.asm: only what is inside main is translated, and this file has no main.` der. Çıktının başında `ORG 0100H` ve `INCLUDE PATCALLS.INC`, sonunda `MOV AH,04H` ve `INT 28H` vardır. n 1'den büyükken `x = x << n`, kartın 80286'sının çalıştırdığı 80186 biçimiyle n'lik bir `SHL` olur.

Bu bir compiler değil: tam çeviremediğini dışarıda bırakır ve bunu söyler. Koşul yok, kullanıcı tanımlı fonksiyon yok, iç içe control flow yok. Tek amacı, yüksek seviyeli bir dildeki döngünün assembly'de nasıl bir döngüye karşılık geldiğini göstermek.

## Örnek program kümesi

Araçla birlikte dört klasörde 53 assembly programı geliyor.

`examples/assignments/` klasöründe 28 laboratuvar ödevi var; PA01'den PA29'a kadar numaralı, PA18 yok. Sıraları laboratuvarın izlencesine uyar: byte aritmetiği ve register kopyalama, bellek doldurma ve string kopyalama, karşılaştırma ve bit inceleme, LED çıkışı, motor disk sayacı, ultrasonik yakınlık, potansiyometreyle motor sürme, yığın işlemleri, hex display, piezo, keypad ile org, en sonda da interrupt vektörleri, IR2 sayacı, timer ve display'de motor hızı.

`examples/demos/` klasöründe 10 algoritma programı var: bubble sort, Fibonacci, faktöriyel, yığın üzerinden string ters çevirme, `REP MOVSB` ile blok kopyalama, `REP STOSB` ile bellek doldurma, `CALL` ve `RET` gösterimi, display'de hex'ten ASCII'ye çevirme, bir geri sayım ve Memory kutusunun Program görünümü için ilk program olan dizi toplama.

`examples/hardware/` klasöründe cihaz seviyesinde 9 kısa program var. Çoğu LED deseni (blink, chase, knight rider, zar, hepsi açık, hepsi kapalı); bunlara ek olarak bir ikili sayaç, `INT 28H` ile seri hatta merhaba yazan bir program ve bir piezo bip var.

`examples/scripts/` klasöründe 6 program var. Dördü donanım köprüsü geliştirilirken yazıldı: `INT 28H` üzerinden bir display testi, 7 segment kodlarını `KYDBUF`'a (0000:047D) yazan bir display denemesi, bir piezo testi ve piezonun bağlı olduğu biti bulan bir port bit tarayıcı. Diğer ikisi Beethoven'ın iki ezgisini piezoda `UPORT1` üzerinden çalar: Neşeye Övgü (Ode to Joy) ve Für Elise'in açılışı. İki eser de kamu malıdır; notalar workbench86 için yazıldı.

`languages` altındaki sekiz örnek sayfanın içine gömülüdür ve bu 53'e dahil değildir.

## Ödevleri değerlendirme

`grader/`, öğrencilerin `.asm` dosyalarını öğretim elemanının bilgisayarında değerlendirir; sayfada "kontrol et" düğmesi yok. Test, girdileri (register, bellek, port) ve karşılaştırılacak çıktıları tanımlar: register'lar, bir adresten ya da label'dan başlayan bellek, PAT ekranındaki metin, `OUT` ile yazılan değerler. Bunların dışında hiçbir şeye bakılmaz; SP, IP ya da öğrencinin hangi register'ları seçtiği sonucu değiştirmez. Her test hem sabit vakalarla hem de tohumlu bir üreteçten gelen rastgele girdilerle çalışır. Beklenen çıktıları, aynı girdilerle çalıştırılan öğretim elemanının çözümü verir. Her girdiyle program iki kez çalıştırılır: bir kez register'lar 0'ken, bir kez de kartın bırakabileceği gibi içlerinde rastgele değerlerle (DF, IF ve TF yükleyicinin ayarladığı gibi kalır). Test, bir çıktıdan sonraki byte'ların değişmeden kalmasını da isteyebilir.

Kartı kullanan programlara, kartın zamanına göre ms cinsinden bir olay çizelgesi verilir: bir tuş, yaklaşan ya da uzaklaşan bir cisim, potansiyometre, bir interrupt isteği. Programların sürdükleri çıkışlar karşılaştırılır: Port 1 ve Port 2'deki seviyeler, motorun DAC'ı, `OUT` ile yazılan değerler; her değişiklik zamanıyla birlikte. Önce sıra ve değerler karşılaştırılır. Sonra her süre testin toleransı kadar (varsayılan %10) sapabilir. Süre bir önceki değişiklikten sayılır; bir olaya verilen yanıtta ise çözümün değişikliğinden önceki son olaydan sayılır. Çözümün kendisi de bütün süreleri o oranda kısaldığında da uzadığında da geçmek zorundadır; böylece test, çözümün kendi zamanlamasından daha sıkı olmaz. Kartta doğru çalışan, ama çözümden yalnız hızıyla ayrılmayan bir program yine de kalabilir: öbür seviyede biten bir ses, fazladan bir değişiklik demektir. Bu yüzden her ödev metni, hattın sonunda hangi seviyede durduğunu söyler. Değerlendirici kartın 8259'unu (interrupt sonu, maske, öncelik, `STI`'dan sonraki komut) ve interrupt bekleyen bir `HLT`'yi modelliyor; sayfa bunları modellemiyor.

```bash
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json teslimler/
```

Komut, her öğrenci için bir satırı olan bir CSV ile her öğrenciye kısa bir geri bildirim dosyası yazar. Dosyada sonuç (İngilizce: passed, wrong result, did not end, stopped on an error, does not assemble, nothing to grade, several .asm files), ilk başarısız girdi, beklenen ve elde edilen değerlerle birlikte, bir de bulunabilen en küçük başarısız girdi yer alır. `grader/examples` altında sekiz ödev var; her birinde görev metni, iskelet ve test bulunur: bellek ve register'larla çalışan PA04, PA09, PA10, PA11 ve PA12, kartı kullanan PA19 (motorun hızını pot belirler), PA24 (tuş takımında org) ve PA28 (piezoyu zamanlayıcı sürer). 6. föy (motor hızı) ve 9. föydeki hız ölçümü değerlendirilemiyor: simülatörün zamanlayıcısı zamanı değil komutları sayıyor; motor diskinin darbeleri de zamanla değil, Port 1 her okunduğunda geliyor. Test biçimi ve her föyde neyin değerlendirilebildiği [grader/README.md](../grader/README.md) dosyasında.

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
| `Alt+1` / `Alt+2` / `Alt+3` | Explorer'a (gizliyse gösterip), editöre, Debug paneline (gizliyse gösterip) odaklan |
| Yukarı ve aşağı oklar | Explorer'da ya da Problems'in satırlarında gez, ya da odaktaki Debug panelini kaydır |
| Explorer'da sol ve sağ oklar | Klasörü kapat ya da aç, ya da üst klasöre veya ilk öğeye geç |
| Terminal ve Problems sekmelerinde sol ve sağ oklar | İki sekme arasında geç |
| `Enter` | Explorer'da seçili dosyayı aç. Problems'in bir satırında o satıra git. Memory kutusunda View, Watch kutusunda Add, terminal girişinde Send yerine geçer. Debug panelinde bir kutunun başlığında `Enter` ya da `Space` kutuyu açar ya da kapatır |
| `F2` / `Del` | My files'taki seçili dosyayı yeniden adlandır ya da sil |
| Satır numarasına tıklama | Breakpoint koy ya da kaldır (her dosyanın kendi breakpoint'leri) |
| Editörde `F9` | İmlecin satırına breakpoint koy ya da kaldır; dosyanın breakpoint'lerini durum çubuğunda söyle |
| `F11` | Step: tek komut ya da sırası gelmiş interrupt |
| `F10` | Step over: bir `CALL`'u ya da interrupt'ı dönene kadar çalıştır |
| `Shift+F11` | Step out: içinde bulunduğunuz `CALL` ya da interrupt dönene kadar çalıştır |

Mac'te Enter, S, Z, Y ve F (bul) için `Ctrl` yerine `Cmd` de çalışır, `Alt` da `Option`'dır. `F10` ve `F11` için, fonksiyon tuşları öyle ayarlanmadıysa `Fn` de basılı tutulur. Command palette ise `Ctrl` ister. Tanıma gitme Mac'te `Cmd+tık`, çünkü orada `Ctrl+tık` sağ tıktır. How to use sayfasında slaytlar arasında ok tuşları, Space, Page Up, Page Down, Home ve End ile gezilir; `F` Present'i açıp kapatır, `Esc` de Present'ten çıkar.

## Dizin yapısı

```
workbench86/
├── index.html                    giriş noktası, bütün script'leri yükler
├── README.md, README.tr.md       kısa başlangıç, İngilizce ve Türkçe
├── CHANGELOG.md                  her build için bir kayıt
├── CONTRIBUTING.md               hata bildirimi, testler ve kodun kuralları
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
│   │   ├── parser.js             satırlar, directive'ler, geçişler, bölgeler
│   │   ├── expr.js               sayılar, ifadeler, DB ve DW listeleri
│   │   ├── operands.js           operand'lar: register'lar, sabitler, bellek
│   │   └── encoder.js            komut kodlama
│   ├── io/
│   │   ├── state.js              port haritası, çevre birimi durumu, timer, ses
│   │   └── ports.js              IN ve OUT işleyicileri
│   └── transpiler/
│       ├── compiler.js           yüksek seviyeli dilden assembly'ye
│       └── bridge.js             arayüz bağlantısı
├── app/
│   ├── main/                     editor.js, sim.js,
│   │                             calls.js (henüz dönmemiş CALL'lar),
│   │                             loops.js (programın döngüleri),
│   │                             regions.js (;@step ... ;@end satırları)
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
│   │                             settings.js (Settings, kutular, görünümler),
│   │                             stepfx.js (What a Step wrote),
│   │                             stepbytes.js (adımın byte'ları, alan alan),
│   │                             neteffect.js (bir adımın değiştirdiği her şey),
│   │                             bottom.js (Terminal ve Problems sekmeleri)
│   ├── highlighter/              render.js, constants.js
│   ├── guide/                    data.js, ui.js
│   ├── lessons/                  data.js (adımlar), ui.js (balon ve halka)
│   ├── serial/                   core.js, upload.js
│   ├── ui/                       command-palette.js, search-replace.js,
│   │                             resize-handles.js, keyboard-nav.js,
│   │                             dialog-keys.js (pencereler ve klavye)
│   └── examples.js               örnek manifest'ini yükler
├── styles/                       8 stil dosyası, preprocessor yok
├── fonts/                        iki sayfanın da fontları: Atkinson Hyperlegible Next ve JetBrains Mono, SIL OFL 1.1, bkz. FONTS.md
├── howto/                        How to use sayfası, Türkçe ve İngilizce, 57 slayt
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
│   ├── assembler.test.js         assembler, NASM'la karşılaştırma
│   ├── engine.test.js            differential kontroller ve sabitlenmiş regresyonlar
│   ├── examples.test.js          örnek program kümesini assemble edip çalıştırır
│   ├── timing.test.js            80286 çevrim sayısı
│   ├── warnings.test.js          uyarılar
│   ├── markdown.test.js          Markdown okuyucu
│   ├── grader.test.js            değerlendiricinin örnek ödevlerdeki testi
│   ├── grader-cli.test.js        grader/grade.js, bir teslim klasörü üzerinde
│   ├── grader/                   elle yapılmış hatalar ve başka yoldan doğru programlar
│   ├── assemble-source.test.js   assembleSource, yan etkisiz assembler
│   ├── patcalls.test.js          PATCALLS.INC (built-in) ve tanıma gitme
│   ├── paths.test.js             My files'ın klasör yolları
│   ├── problems.test.js          Problems sekmesinin satırları
│   ├── editor.test.js            kelime listeleri, ipuçları, ISA rehberi, breakpoint'ler
│   ├── import.test.js            Export, Import ve Open ile bir .hex ya da .bin
│   ├── lessons.test.js           dersler, assembler ve işlemci üzerinde
│   ├── html.test.js              dosya ve ad okuyan sayfa kodu
│   ├── steps.test.js             geçmişin adımları, döngüler ve bölgeler
│   └── README.md
└── docs/
    ├── manual.md                 bu kılavuzun İngilizcesi
    ├── manual.tr.md              bu dosya
    ├── KNOWN_ISSUES.md           hala açık olanlar ve kartta henüz görülmeyenler
    ├── hardware-guide.md         kart bağlantısı ve sorun giderme, İngilizce
    ├── lab-hizli-kullanim.md     laboratuvar hızlı kullanım notu, Türkçe
    ├── figures/                  üç SVG diyagram, belgelerde kullanılmıyor
    └── screenshots/              README'lerdeki ve bu kılavuzdaki görseller
```

## Tarayıcı desteği

| Tarayıcı | Simülatör | WebSerial yükleme |
|---|---|---|
| Chrome 89 ve sonrası | Evet | Evet |
| Edge 89 ve sonrası | Evet | Evet |
| Opera, Brave gibi diğer Chromium tarayıcılar | Evet | Web Serial API'yi koruyan sürümlerde evet |
| Firefox 151 ve sonrası | Evet | API var, siteye özel bir eklenti izniyle açılır; workbench86 orada denenmedi |
| Firefox 151'den önce | Evet | Hayır |
| Safari | Evet | Hayır, API yok |

WebSerial ayrıca secure context ister; yükleme `https://` ya da `http://localhost` üzerinden çalışır, `file://` üzerinden çalışmaz. WebSerial olmayan bir tarayıcıda Device ve Upload and Run düğmeleri pasif kalır, üzerlerine gelince `No WebSerial here: upload with Chrome or Edge, over https or localhost` yazar.

Dosyaların tarayıcıda saklanması ve zip yedeği bu tarayıcıların hepsinde çalışır. My files'ı bir klasörde tutmak File System Access API ister; bu API yalnızca Chrome ve Edge'de var.

Yerleşim üç sütunludur ve 1024 px'ten geniş bir masaüstü penceresi için yapıldı. Üst çubukta Upload and Run, Device ve Settings durur. How to use, ISA Guide, tema ve kaynak koda bağlantı ⋮ menüsündedir; Ports ve Export / Import, Settings'in sekmeleridir. Başlığın solundaki düğme dosyaları gizler, yerlerini editör alır; `Alt+1` ya da aynı düğme onları geri getirir, seçim hatırlanır. Üst çubuğun en sağındaki düğme Debug panelini aynı biçimde gizler. `Alt+3` ya da aynı düğme onu geri getirir; command palette'ten Run, Step, Back ve Fwd de getirir.

Pencere 1024 px'ten darsa üç sütun 641 px'e kadar daralarak yan yana kalır. Pencere 640 px ya da daha darsa sayfa kaydırılan tek bir sütun olur: önce dosyalar, sonra editör, en altta Debug paneli. Editörün bölümü pencerenin %60'ı yüksekliğindedir. Assemble şeridi ve altındaki panel yer isteyince uzar; böylece kodun en az altı satırı ve yatay kaydırma çubuğu görünür.

Yüksekliği 600 px ya da daha az olan bir pencerede, örneğin %150-200 yakınlaştırılmış bir dizüstünde, şerit en çok bir buçuk satır yüksekliğindedir, üç sütunda editörün altındaki panel de daha alçaktır. Böylece şerit ve Problems açıkken editör dört satırını korur, durum çubuğu da pencerede kalır. Bu, 1366×768'lik bir dizüstünde %200'de tutar: tarayıcı penceresinde de (683×309 ile 683×324 arası), tam ekranda da (683×384). 380 px ya da daha alçakta Problems o zaman listesinin bir iki satırını gösterir ve kayar. 640 px ya da daha dar bir pencerede (1280×800'lük bir dizüstü %200'de 640×400'dür), hatalı bir Assemble sütunu şerit, editör ve durum çubuğu görünecek kadar kaydırır. Editörün altındaki panel açıksa şerit, editör ve panelin üstü görünür, durum çubuğu panelin altında kalır.

## Test durumu

Testler motoru tarayıcısız çalıştırıyor. `tests/run.sh`, `tests/stubs.js` dosyasını `core/cpu`, `core/io` ve `core/assembler` altındaki dosyalarla birleştirip tarayıcı dışında çalıştırır; böylece assembler ve CPU bir sayfaya, DOM'a ya da cihaza gerek kalmadan çalıştırılabilir. `node` kullanır, node yoksa `osascript` üzerinden JavaScriptCore'a geçer. Transpiler'ı yalnız `editor.test.js` yükler. GitHub aynı script'i her push ve pull request'te `node` ile çalıştırır (`.github/workflows/test.yml`).

```bash
./tests/run.sh           # bütün suite'ler
./tests/run.sh engine    # tek bir suite
```

On yedi suite var:

1. Assembler'ı bağımsız bir assembler olan NASM'la karşılaştıran bir differential test. 294 kaynak satırı, aynı komut için NASM'ın verdiği byte'ları (ya da aynı işi yapan eşdeğer bir kodlamayı ya da, işaretli satırlarda, workbench86'nın eski sürümlerden koruduğu byte'ları) veya bir hatayı vermek zorunda. Birkaç bütün program da label yerleşimini ve ileri referansları denetliyor.
2. Sonuçları ve flag'leri elle hesaplanmış 8086 değerleriyle karşılaştıran bir differential test; differential testin şimdiye kadar bulduğu her hata için de ayrıca sabitlenmiş bir vakası var.
3. Örnek program kümesi: 53 programın hepsi assemble olmalı ve en fazla 100.000 adım boyunca bilinmeyen bir opcode'a ya da uygulanmamış bir yola düşmeden çalışmalı.
4. Cycle ve Time'ın arkasındaki 80286 çevrim sayımı. Örnek programlardaki her komut için çözdüğü uzunluk assembler'ınkiyle aynı olmalı, küçük programlar da veri sayfasından elle toplanmış çevrim sayılarını vermeli.
5. Uyarılar: her tür ona yol açan adımda çıkmalı; doğru bir programda ve örnek programların hiçbirinde uyarı olmamalı.
6. Markdown okuyucusu: `.md` dosyasındaki bir betik ya da HTML metin kalmalı, `javascript:` adresi bağlantı olmamalı, tablolar, listeler ve kod blokları doğru çıkmalı, tuhaf girdiler (binlerce iç içe alıntı, çok uzun bir başlık) onu kilitlememeli.
7. Değerlendirici, sekiz örnek ödevde. Her çözüm kendi testinden geçmeli. Elle yapılmış 42 hata yakalanmalı (17'si kartın aygıtlarında: yanlış port ya da bit, interrupt sonu eksik, yanlış vektöre konmuş interrupt handler'ı, ters eşlenmiş tuşlar, perdesi kaymış nota). Başka yoldan doğru olan 10 program geçmeli. Testlerin yakalayamadığı 4 hata nedenleriyle birlikte listelenmeli. Çizelgedeki interrupt'lar, cisimler ve portlar karttaki gibi çalışmalı.
8. Değerlendiricinin komut satırı, bir teslim klasörü üzerinde.
9. `assembleSource`, yani Assemble düğmesinin yan etkileri olmadan çalışan assembler. Örnek programlarda, DW satırı olan iki programda ve her birinin bozulmuş 36 kopyasında motorun hiçbir global değerini değiştirmemeli. Assemble onun döndürdüğünü göstermeli ve yüklemeli (başarısız bir Assemble önceden yüklü programı korumalı), 21 hata mesajı da olduğu gibi kalmalı.
10. PATCALLS.INC (built-in) sekmesi ve tanıma gitme. Metin 51 adın her birini bir kez yazmalı ve tablodaki değerlere assemble olmalı. Tıklama kuralları küçük kaynaklarda tutmalı. Örnek programlarda ve bir label'ı ikinci kez tanımlanmış kopyalarında 1.215 sıçramanın her biri assembler'ın sıçradığı satıra gitmeli.
11. My files'ın klasör yolları (`app/files/paths.js`): New ve Rename kutusunun neyi alıp neyi reddettiği, eski sürümlerin adları, alınmış bir adın `-2`'si, büyük-küçük harf (`ı` ve `İ` dahil) ve ayrı yazılmış aksanlar, `__proto__` adlı bir klasör, bir zip'teki `aux.asm`'nin alacağı yeni ad (içinde 200.000 noktalık bir dizi olan adınki de, bir saniyenin çok altında) ve iki dosyayı aynı ada düşürecek bir klasör taşıma.
12. Problems sekmesi: `app/editor/problems.js`, `app/editor/analysis.js` ve `app/panels/bottom.js` ile birlikte düz nesnelerden kurulmuş bir sayfada yükleniyor. Örnek programlarda ve her birinin bozulmuş dört kopyasında, 265 kaynakta, satırları Assemble şeridinin satırları, sayısı da düğmenin gösterdiği sayı olmalı: denetimden sonra, bir satır yazılırken ve üste bir satır eklenince. Check while typing kapalıyken ve bir `.inc` sekmesinde listeyi Assemble doldurmalı, satırları da üste eklenen satırlarla kaymalı. Ayrıca şunları denetliyor:
   - o zamandan beri değişen bir satırın hatası kalkar, iki yeri birden değiştiren tek adım da aradaki hataları korur;
   - kırmızı numaralar (bir `.inc` sekmesinde ve bir `.md` sekmesinde reddedilen Assemble'da da), yazmadan gelen bir değişiklikte gizlenen mesaj ve 400 rastgele düzenlemede `liveSame`;
   - şerit ilk düzenlemede ya da öne başka bir dosya gelince kalkar, ama o zamandan beri gelen başka bir mesaj kalır;
   - durum çubuğuna ve ekran okuyucuya kaç hata olduğu ve ilki, araya girmeyen tek bir canlı bölgeden, bir kez gider ve şerit kapanınca (×'le de) silinir;
   - denetimin çalışmadığı yerde üstüne gelmek ve `F8` son Assemble'ın hatalarını okur, onun metnine dönen bir Undo da hepsini geri getirir;
   - başka bir sekme üste satır ekleyince yazılan satır işaretlenmez;
   - Tab durağı, yalnız kendi dosyasında, hatasına geri döner; bir satıra tıklamak da arada gelen bir değişikliği izler;
   - yeniden adlandırma, bir örneğin kopyası ya da silme satırları dosyayla birlikte götürür;
   - açık dosya yokken Assemble ile Upload yüklü programı bırakır, Reset onu baştan başlatır ya da yüklü program olmadığını söyler. Mesajları, reddedilen bir Assemble'ınki gibi, bir dosya öne gelince gider;
   - işaretli satır yokken `F8`'in ne dediği.
13. Editörün kelime listeleri ve ISA rehberi, motorla karşılaştırılarak:
   - highlighter listesindeki, assembler'ın aldığı her mnemonic'in bir ipucu olmalı, `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ` ve `LOOPNZ` de dahil; her biri completion'da da bulunabilmeli;
   - rehberin yazdığı her komut assemble olmalı; segment register'ları, her `INT 28H` çağrısı, timer, motor, ADC, girişler, interrupt denetleyicisi, `IN`, `OUT`, `HLT` ve `TF` için söyledikleri motorun yaptığı olmalı;
   - imlecin sütununu karaktere, karakteri sütuna çeviren yardımcılar editörün tab'ı çizişiyle uyuşmalı;
   - highlighter'ın renklendirdiği her kelime assembler'ın aldığı bir kelime olmalı, assembler'ın aldığı her kelime de renklendirilmeli; kabul etmediği altısı (`MOVS` gibiler ve `SEG`) komut yerinde düz kalmalı;
   - rehberin kısayol tablosu bu kılavuzunki olmalı;
   - düz nesnelerden kurulmuş iki sekmeli bir sayfada, metin değişince breakpoint'ler `linesFollow`'un koyduğu yere gitmeli: elle yazılmış değişikliklerde ve 300 rastgele değişiklikte. Yeniden adlandırma, kopya, iki sekmeden birinde bırakılan klasör, silme, sayfa yenileme ve dolu depoda da doğru kalmalı. Bir Run çizildikleri her satırın komutunda durmalı: satırlar taşındıktan sonra da, 300 rastgele düzenleme turunda, Undo ve Redo'dan sonra da, bir ve iki sekmede, her biri 200 turda;
   - Translate to ASM yalnızca `main`'i okumalı, bir satırı ancak assembly aynı işi yapıyorsa çevirmeli, dışarıda bıraktığı satırları, bir byte'a sığmayan değerler de dahil, saymalı, yorumları saymamalı;
   - Watch listesi sayfa yenilenince geri gelmeli.
14. Export ve Import (`app/main/editor.js`), düz nesnelerden kurulmuş bir sayfada. Export'un biçimini ve Intel HEX'i okuyan kodu satır satır denetliyor (checksum, uzunluk, bitiş kaydı, genişletilmiş adres ve başlangıç adresi kayıtları, başa saran ve sarmayan bir kayıt, başlangıç satırı, reddedilen satırlar). Bir Import'un nereden başladığını ve neyi saydığını, editörün üstünde bıraktığı notu, ekran okuyucunun duyduğunu ve Export'un metnini de denetliyor. 53 örnek programın hepsinde Export ve onun Import'u aynı belleği, başlangıcı ve metni vermeli. Assembler FFFF'i aşan bir satırı ya da `ORG`'u reddetmeli. Browse'tan ve Open'dan gelen bir `.hex` ya da `.bin` belleğe, Open'ın aldığı öteki dosyalar My files'a gitmeli; okunamayan bir dosya da adıyla söylenmeli.
15. Tarayıcı olmadan, bir dosyadan ya da programdan metin veya ad alan sayfa kodu: altı dosya türünün renklendiricileri ve bir denetimin işaretlediği satır, Memory kutusunun ASCII sütunu, renkli katmandaki U+0000, bir dosya adının ya da bir watch'ın nasıl arandığı (`constructor` ya da `__proto__` hiçbir şey bulmamalı), Markdown okuyucusunun uzun satırlardaki işi, bir zip'in sınırları ve notu.
16. Geçmişin adımları (`app/main/sim.js`, `app/main/calls.js`, `app/main/loops.js`, `app/main/regions.js`, `app/panels/neteffect.js`):
   - Current instruction'ın bir Step'in ya da bir Run'ın değiştirdiği diye söyledikleri (her register ve her bayrak, yer yer bellek, yığına itilen word'ler ve SP'nin altında kalan byte'lar, kaç kez ve son değeriyle portlar), Back ve Fwd'den sonra da;
   - bir interrupt'ın kendi başına bir adım olduğu, handler'ın ilk satırındaki bir breakpoint'in Run'ı durdurduğu ve bunun komut ve çevrim sayılarını değiştirmediği;
   - Step over ile Step out: bir `CALL`, kendini çağıran bir `CALL`, beklemedeki ya da içeride alınan bir interrupt, breakpoint, `HLT`, sınır, dönüşün ters gidebileceği yolların her biri mesajıyla (`POP`'suz bir `PUSH`, bir `RET`'ten, bir `RET n`'den ya da bir `IRET`'ten önce; değiştirilen ya da yığından alınan bir dönüş adresi; değişen `SS`; yer değiştiren `RET` ile `IRET`), 0000'ın ötesine geçen SP, en çok 1.000 açık CALL, bir de tuşları;
   - geri sıçramalardan bulunan döngüler (çağırdıkları yordam döngüde değil; içinden geçtikleri başka yerdeki kod döngüde; programın geri gelmediği yerde döngü yok; testinden girilen bir iç döngü; aynı anda 8.000 döngü), içinde bir `CALL` olan, bir `RET`'le ya da bir `CALL`'la çıkan, çıkışı olmayan ve çıkışını hiç kullanmayan döngülerle Next iteration ve To the loop's end;
   - Back out: Back'in tuttuğu 500 adımın ve tutulan 1.000 açık CALL'un ötesinde de; bir Step over'ın girdiği bir `CALL`'dan ve başka bir yordamda başlamış bir Run'dan sonra da, o yordam Run o 1.000'i aşmadan dönmüş olsa bile; dönmüş bir `CALL`'dan geçen bir Run'dan sonra da;
   - bölgeler: işaretleri, ardlarından gelen kelimeler ve hataları, bir bölgede ve bir breakpoint'ten sonra içinde Step, ilk satırındaki bir breakpoint'te de, içinde Back ve Fwd, işaretli bir yordam ve interrupt handler'ı, bölgeye gelince bekleyen bir interrupt, sınır ve `changes`'in saydığıyla bölgenin değiştirdiği. Bu son karşılaştırma içinde alınan bir interrupt'la da, tutulan 1.000 açık CALL'un ötesinde de, önekli olanlar da dahil SP'nin altındaki yerel değişkenlerle de denetleniyor; `MOV` ile indirilen ya da FFFF'ten taşan bir `ADD SP`'den sonraki SP'nin altındaki veri karşılaştırılmıyor. Yüklenip geri konan ES ve bölgede ya da çağırdığı bir yordamda bir `HALT` de denetleniyor.

17. Dersler (`app/lessons/data.js`). Her adım en çok tek bir yeni şey öğretiyor ve hiçbir cümle, henüz bir adımda öğretilmemiş bir komutun, register'ın ya da düğmenin adını anmıyor. Ardından her ders assembler ve işlemci üzerinde baştan sona yürüyor: bir adım ancak işi yapılınca bitiyor, erken basılan bir düğme ya da geri alınan bir değişiklik öğrenciyi geri döndürüyor, öne başka bir dosya gelince ders bekliyor ve cümlelerdeki sayılar işlemcinin verdiği sayılar. Her cümlenin İngilizcesi de Türkçesi de var.

Bu suite'ler sırasıyla 373, 107, 55, 16, 17, 46, 311, 16, 44, 31, 82, 55, 218, 112, 99, 102 ve 44 kontrol çalıştırıyor ve hiçbiri başarısız olmuyor. Bir suite hata bildirirse script sıfırdan farklı bir çıkış koduyla biter. Ayrıntılar [tests/README.md](../tests/README.md) dosyasında.

`app/` altındaki koddan testler yalnız şu parçaları kapsıyor:

- Markdown okuyucusu (`app/render/markdown.js`);
- Export, Import ve Open (`app/main/editor.js`'teki bölümleri; Step ve açık dosya yokken Reset (`app/main/sim.js`), Open file here (`app/files/dirs.js`) ve My files'ın ad ve boyut denetimleriyle (`app/files/core.js`'teki `nameClean`, `app/files/folder.js`'teki `FD_MAX_SIZE`));
- net etki kutusuyla Step, Run, Back, Fwd, Step over, Step out, Back out, Next iteration, To the loop's end ve `;@step` bölgeleri (`app/main/sim.js`, `app/main/calls.js`, `app/main/loops.js`, `app/main/regions.js`, `app/panels/neteffect.js`);
- My files'ın klasör yolları (`app/files/paths.js`);
- tanıma gitmenin metni ve kuralları (`app/editor/patcalls-inc.js`, `app/editor/symbols.js`, kullandıkları `app/highlighter/constants.js` kelime listeleriyle);
- Problems sekmesinin listesi ile sayısı (`app/editor/problems.js`, `app/editor/analysis.js`, `app/panels/bottom.js`; yeniden adlandırma, kopya ve silmenin `app/files/dirs.js` ile `app/files/save.js`'te taşıdıklarıyla; `app/render/core.js`'teki `sLog` ve şeridin yardımcılarıyla);
- ipuçları ve ISA rehberi (`app/editor/tooltips.js`, `app/guide/data.js`);
- metin değişince breakpoint'lerin gittiği satırlar (`app/editor/analysis.js`'teki `linesFollow`, `app/main/editor.js`'teki `bpProgram` ve `lineNow`);
- on beşinci suite'in okuduğu kod (`app/highlighter/render.js`, `app/panels/display.js`, `app/examples.js`, `app/editor/features.js`'teki `evalWatch`, `app/files/tree.js`'teki `getFileIcon` ve `app/files/zip.js`'teki zip okuyucusu).

Editörün geri kalanı, paneller ve donanım köprüsü hala elle kontrol ediliyor. Otomatik bir tarayıcı test paketi yok. Dosya saklama, klasör ve zip kodu ile My files'ın klasörleri, depoya dahil olmayan betiklerle headless Chrome'da denendi.

workbench86 fiziksel kartta da kullanıldı. Nisan 2026'daki lab oturumlarında `C 0080:0100` ve `G 0080:0100` ile yapılan yüklemeler çalıştı, kart piezosunda iki şarkı çaldı. Yazar dışında bir öğrencinin lab oturumu, program yükleme yolunda yalnızca `ORG`'u varsayılan adres olmayan programlarda görülen bir hata buldu. Ekim 2026'da öğrencilerin kendi dizüstü bilgisayarlarından yapılan yüklemeler bir seri port hatasından sonra başarısız oldu. İkisi de düzeltildi; her `C`, `G` ve `T` 0080 segmentini yazıyor. Yükleme, onu PAT monitörünün bir modeline karşı çalıştıran betiklerle ve Chrome'da sahte bir seri portla denendi, ama gerçek bir kartta henüz denenmedi; bu betikler depoda yok. Kart bekleyen maddeler [KNOWN_ISSUES.md](KNOWN_ISSUES.md#not-yet-seen-on-a-board) dosyasında.

## Bilinen sınırlar

- Yükleme yalnızca Chrome ve Edge'de denendi. Safari'de ve 151'den önceki Firefox'ta WebSerial yok, bu yüzden onlar karta yükleyemez. Firefox 151 ve sonrasında API siteye özel bir eklenti izniyle açılır; orada denenmedi.
- `INCLUDE` yalnızca `PATCALLS.INC` dosyasını kabul eder. Başka bir `INCLUDE` satırı assembler hatası verir.
- Yazarken denetim 262.144 karakterden uzun bir dosyayı (düz ASCII'de 256 KB) ve denetimi yarım saniyeden uzun süren bir dosyayı atlar; Assemble onları yine denetler.
- Assembler'ın bazı kuralları MASM'dan farklıdır. Yalın bir label adresini verir, yani `MOV AX,COUNT` bir `COUNT DW` değişkeninin adresini yükler (değişkeni okumak için `[COUNT]` yazın). Boyutunu belirleyen bir şey taşımayan bellek operandı word sayılır. Baştaki `0` ve `H` eki olmayan hex rakamları sayıyı hex yapar. Değerler 16 bitte başa sarar. `/` JavaScript'in bölmesidir. Bir label iki kez tanımlanabilir. Liste [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#assembler) dosyasında. `PUSHA`, `POPA`, sayıyla shift ve sabitli `IMUL` dışındaki 80186 ve 80286 eklemeleri assemble edilmez.
- Far `CALL`, far `JMP` ve far `RET` uygulanmadı; protected mode ve FPU da yok. CPU modeli real mode'un bir alt kümesi.
- Back geçmişin en fazla 500 adımını tutar. Bir Run bunlardan biridir: Run'dan sonra Back, Run'ın içinde bir noktaya değil, Run'ın başladığı yere döner. 500'den eski adımlar silinmiş olur; oraya dönmek için Reset'e basıp programı yeniden çalıştırmak gerekir.
- MUART timer'ı zamanı değil, çalışan komutları sayar. Timer ya da `WTNMS` kullanan programlar Max'tan düşük hızlarda dakikalar sürer. Cycle ve Time 80286 saat çevrimlerini sayar, ama simülatördeki timer bunları kullanmaz.
- Potansiyometre, ultrasonik ve optik girişlerin kontrolü yok, sabit değerlerde kalırlar. IR0 ve IR1 hiç tetiklenmez; PIC maskesi ve timer saat seçimi dikkate alınmaz.
- Piezo sabit 1 kHz çalar, bu yüzden `PZO`'yu açıp kapatarak elde edilen perde duyulmaz. `TONE` ve `NOTOFF` yalnızca simülatörde çalışır.
- Simülatör SS=0080 ve SP=FFF0 ile başlar. Kartta SS = 0F80 ve SP = 0800'dür (bkz. [Kart notları](#kart-notları)).
- Export, programın 0080 segmentindeki aralığının Intel HEX değil, sade dökümünü yazar. Programın çalışırken bu aralığın dışına yazdığı, örneğin yığını, dökümde yoktur.
- Intel HEX yükleme yolunun düğmesi yok ve `ORG 0100H` varsayar.
- Transpiler bilerek kısıtlı: koşul yok (`if`, `else` ve koşullu döngü yorum olarak dışarıda kalır ve sayılır), kullanıcı tanımlı fonksiyon yok, iç içe control flow yok, yalnızca sonsuz döngüler var ve en fazla altı değişken olur.
- Dosyalar yalnızca bu bilgisayardaki bu tarayıcıda saklanır. Başka bir bilgisayarda, site verileri silindikten sonra ya da kapanmış bir gizli pencerede yoktur. Safari de workbench86'yı açmadığınız yedi Safari kullanım gününden sonra onları siler. Ortak bir bilgisayarda aynı tarayıcıyı açan bir sonraki kişi de onları görür. Dosyaları tek tek ya da zip olarak indirin.
- My files'ı bir klasörde tutmak yalnızca Chrome ve Edge'de çalışır, alt klasörleri 4 kat derinliğe kadar okur, oradaki dosyaları silmez; oradaki klasörleri de yeniden adlandırmaz, taşımaz, silmez.
- My files'ın klasörleri command palette'te yok: New folder Explorer'ın sağ tık menüsünde; New ya da Rename kutusuna yazılan bir yol da klasör açar. Eski bir sürüm klasördeki dosyayı düz bir listede tam yoluyla gösterir; bu sürümün taşıdığı bir dosyaya yaptığı değişiklik eski adla, taşınan dosyanın yanında kalır.
- 1024 px'in altında üç sütun dardır; telefonda sayfa kaydırılan uzun tek bir sütundur.
- Otomatik bir tarayıcı test paketi yok.
- Applications Module'den yalnız iki LED çubuğu çizilir. Motor, encoder ve algılayıcılar I/O Log, Settings'in Ports sekmesi ve PAT Display kutusu üzerinden okunur. `EXIT`'ten sonra LEDs kutusu son deseni gösterir; kartta ise monitör portları sıfırlar ve LED'ler söner.
- Kart bağlıyken Debug paneli kilitlidir. Kart sayfaya durum bilgisi göndermez; portları tek tek karta aktaran canlı bir köprü de yoktur.
- Karttaki keypad ve display denetleyicisinin adresi bilinmiyor, kartın tuş takımının hangi kodları verdiği de. Keypad kutusu, PC klavyesi gibi ASCII kodları verir.

Tam liste [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md) dosyasında.

## Bu sürüm hakkında

Bu kılavuz 24 Aralık 2026 sürümünü anlatıyor. Editörün üstündeki bir not bu tarihi söyler ve daha eski bir sürüme, 14 Kasım 2026 sürümünün bu sayfanın yanındaki kopyasına bağlantı verir. O kopya aynı dosyaları açar. Notun × düğmesi notu o tarayıcıda bir sonraki sürüme kadar kapatır.

workbench86 tek sayfalık bir uygulama: tarayıcının olduğu gibi yüklediği düz JavaScript ve CSS dosyaları. Herhangi bir statik sunucudan çalışır; büyük kısmı `file://` üzerinden de çalışır. Sayfa başka bir sunucuya istek göndermez: iki web fontu, Atkinson Hyperlegible Next ve JetBrains Mono, `fonts/` klasöründe; How to use sayfası da aynı klasörü kullanıyor.
