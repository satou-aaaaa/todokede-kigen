// 届け出いつまで？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、e-Gov 法令検索の条文に書いてある届け出・手続きの期限だけ（2026-11-17 に読んだ。下の SRC）。
// 1問は、届け出や手続きの場面を見て、期限（あらかじめ・7日以内〜10か月以内）を選ぶ。正解したら2段目「どこに出す？」を選ぶ。
// 書き方・必要な書類・手数料・遅れたときの過料・期間の数え方の細目は扱わない。窓口の案内の代わりにしない。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS は最後に足すだけにし、足す種類には since:"YYYY-MM-DD"（出し始める日・公開の翌日以降）を付ける。
// 日の抽選はその日にあった種類だけから選ぶので、過去の日と今日の5問は変わらない。言い回し（選び肢・問いの文）は足さない（保存ずみの tag から別の文ができるため）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const EGOV = (id) => "https://laws.e-gov.go.jp/law/" + id;

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    koseki: ["e-Gov 法令検索「戸籍法」", EGOV("322AC0000000224")],
    juki: ["e-Gov 法令検索「住民基本台帳法」", EGOV("342AC0000000081")],
    kyokenbyo: ["e-Gov 法令検索「狂犬病予防法」", EGOV("325AC1000000247")],
    minpo: ["e-Gov 法令検索「民法」", EGOV("129AC0000000089")],
    kenkohoken: ["e-Gov 法令検索「健康保険法」", EGOV("211AC0000000070")],
    kokuho: ["e-Gov 法令検索「国民健康保険法施行規則」", EGOV("333M50000100053")],
    nenkin: ["e-Gov 法令検索「国民年金法施行規則」", EGOV("335M50000100012")],
    shizan: ["e-Gov 法令検索「死産の届出に関する規程」", EGOV("321M30000100042")],
    shotoku: ["e-Gov 法令検索「所得税法」", EGOV("340AC0000000033")],
    sozoku: ["e-Gov 法令検索「相続税法」", EGOV("325AC0000000073")],
    hokan: ["e-Gov 法令検索「自動車の保管場所の確保等に関する法律」", EGOV("337AC0000000145")],
    sharyo: ["e-Gov 法令検索「道路運送車両法」", EGOV("326AC0000000185")],
  };

  // 選び肢になる期限（10。短い順）
  const LEVELS = ["あらかじめ", "7日以内", "10日以内", "14日以内", "15日以内", "20日以内", "30日以内", "3か月以内", "4か月以内", "10か月以内"];
  // 2段目「どこに出す？」の3つ（種類ごとに決まる）
  const GRP_OF = {};
  const GROUPS = {
    shicho: { name: "市区町村", sub: "役所・役場" },
    zeimu: { name: "税務署", sub: "所得税・相続税" },
    hoka: { name: "そのほか", sub: "家庭裁判所・警察署・運輸支局・健康保険の保険者" },
  };
  const GRP_WHY = {
    shicho: "戸籍・住民票・国民健康保険・国民年金（第1号）・犬の登録・死産の届け出は、市区町村長に出します（それぞれの法令の条文）。",
    zeimu: "所得税の申告と相続税の申告は、税務署長に出します（所得税法 第125条・相続税法 第27条）。",
    hoka: "相続の放棄は家庭裁判所（民法 第938条）、車庫の変更は警察署長、車の登録は国土交通大臣（運輸支局）、任意継続は健康保険の保険者へ出します。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end

  // 選び肢：やさしいは3つ（まぎらわしい期限 near を入れない）、ふつうは4つ、むずかしいは4つ（near を1つ必ず入れる）
  function distract(R, a, lv, near) {
    const all = LEVELS.map((_, i) => i).filter((i) => i !== a);
    if (lv === 0) return pickN(R, all.filter((i) => !near.includes(i)), 2);
    if (lv === 1) return pickN(R, all, 3);
    const nb = all.filter((i) => near.includes(i)), rest = all.filter((i) => !near.includes(i));
    return [...pickN(R, nb, 1), ...pickN(R, rest, 2)];
  }
  function kigenQ(a, sit, near) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, a, lv, near);
      const q = sit[si] + "　期限は？";
      return { type: "act", media: sit.media, q, opts: shuffle(R, [a, ...ds]).map((i) => LEVELS[i]), ans: LEVELS[a], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // id：種類、lv：難しさ、ans：答えの期限、grp：出す先、name：帳に出す名前、look：1回目のヒント、key：2回目のヒント（条文の言葉）、why：説明、sit：言い方、src：出典、near：まぎらわしい期限、media：問いの見出し
  // 条文の言葉をヒントに出すときに、意味を変えずに読みやすくする（「三月」→「3か月」・「知つた」→「知った」・漢数字→数字）。
  // 条文の「三月」は3か月のこと（3月とまちがえやすい）。shared-workflows の scripts/game-ja.mjs の law:raw が見る（routines/game-ja.md）
  const KN = { "〇": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
  const kanjiNum = (s) => { let n = 0, c = 0; for (const ch of s) { const u = { "十": 10, "百": 100, "千": 1000 }[ch]; if (u) { n += (c || 1) * u; c = 0; } else c = KN[ch]; } return n + c; };
  const lawPlain = (s) => String(s)
    .replace(/([〇一二三四五六七八九十百千]+)(?:箇月|月(?![〇一二三四五六七八九十0-9]*日))/g, (_, k) => kanjiNum(k) + "か月")
    .replace(/([〇一二三四五六七八九十百千]+)(年|日|か月|週間|時間|歳|分の|条|項|号|メートル|キロメートル|キログラム|トン|人|回)/g, (_, k, u) => kanjiNum(k) + u)
    .replace(/(分の|条の)([〇一二三四五六七八九十百千]+)/g, (_, p, k) => p + kanjiNum(k))
    .replace(/([一-龯]|[あよなわ])つ(た(?!め)|て)/g, "$1っ$2");
  const K = (id, lv, ans, grp, name, look, key, why, sit, src, near = [], media = "届け出") => {
    const a = LEVELS.indexOf(ans), nr = near.map((n) => LEVELS.indexOf(n));
    if (a < 0 || nr.some((i) => i < 0)) throw new Error("期限の名前がちがう: " + id);
    if (!GROUPS[grp]) throw new Error("出す先がちがう: " + id);
    if (!src.every((s) => SRC[s])) throw new Error("出典がちがう: " + id);
    sit.media = media;
    return { id, lv, a, ans, grp, near: nr, name, look, key: lawPlain(key), why, src, make: kigenQ(a, sit, nr) };
  };

  const KINDS = [
    // ---- やさしい（よく出す届け出） ----
    K("shussei", 0, "14日以内", "shicho", "出生届", "生まれてから2週間です。", "出生の届出は、十四日以内…にこれをしなければならない。",
      "国内で生まれた子の出生届は、14日以内に出します（戸籍法 第49条）。",
      ["赤ちゃんが国内で生まれた。出生届を出す。", "子どもが生まれたときの出生届。"], ["koseki"], ["15日以内"]),
    K("shibo", 0, "7日以内", "shicho", "死亡届", "1週間です。", "死亡の届出は、…死亡の事実を知つた日から七日以内…に、これをしなければならない。",
      "国内での死亡の届出は、死亡を知った日から7日以内に出します（戸籍法 第86条）。",
      ["家族が国内で亡くなった。死亡届を出す。", "国内での死亡を知ったときの死亡届。"], ["koseki"], ["10日以内"]),
    K("tennyu", 0, "14日以内", "shicho", "転入届", "引っ越してから2週間です。", "転入をした者は、転入をした日から十四日以内に…届け出なければならない。",
      "ほかの市区町村から引っ越してきたときの転入届は、引っ越した日から14日以内です（住民基本台帳法 第22条）。",
      ["ほかの市から引っ越してきた。転入届を出す。", "別の町から新しい町へ住所を移したときの転入届。"], ["juki"], ["15日以内"]),
    K("tenshutsu", 0, "あらかじめ", "shicho", "転出届", "引っ越す「前」に出します。", "転出をする者は、あらかじめ、…届け出なければならない。",
      "ほかの市区町村へ引っ越すときの転出届は、引っ越す前に（あらかじめ）出します（住民基本台帳法 第24条）。",
      ["今の市から別の市へ引っ越す予定。転出届を出す。", "住んでいる町を出て、ほかの町へ移る予定のときの転出届。"], ["juki"], ["7日以内"]),
    K("inu", 0, "30日以内", "shicho", "犬の登録", "1か月くらいです。", "犬を取得した日…から三十日以内に、…犬の登録を申請しなければならない。",
      "犬を飼い始めたら、取得した日（生後90日以内の犬は90日を過ぎた日）から30日以内に登録を申請します（狂犬病予防法 第4条）。",
      ["生後半年の犬を家に迎えた。犬の登録を申請する。", "大人の犬を譲り受けて飼い始めた。犬の登録を申請する。"], ["kyokenbyo"], ["20日以内"], "登録"),
    K("hoki", 0, "3か月以内", "hoka", "相続の放棄", "季節がひとつ変わるくらいです。", "相続の開始があったことを知った時から三箇月以内に、…放棄をしなければならない。",
      "相続を放棄するかどうかは、自分が相続人になったと知った時から3か月以内に決めます（民法 第915条）。",
      ["親が亡くなり、借金が多いので相続を放棄したい。", "自分が相続人になったと知った。相続を放棄するかを決める。"], ["minpo"], ["4か月以内"], "手続き"),
    // ---- ふつう（知っていると助かる届け出） ----
    K("tenkyo", 1, "14日以内", "shicho", "転居届", "同じ市の中の引っ越しも、転入と同じ日数です。", "転居をした者は、転居をした日から十四日以内に…届け出なければならない。",
      "同じ市区町村の中で引っ越したときの転居届は、引っ越した日から14日以内です（住民基本台帳法 第23条）。",
      ["同じ市の中で引っ越した。転居届を出す。", "同じ町の中で住所が変わったときの転居届。"], ["juki"], ["15日以内"]),
    K("setai", 1, "14日以内", "shicho", "世帯変更届", "住民票の届け出は、そろって同じ日数です。", "その変更があつた日から十四日以内に、…届け出なければならない。",
      "引っ越さずに世帯主が変わったときなどの世帯変更届は、変わった日から14日以内です（住民基本台帳法 第25条）。",
      ["引っ越さずに、家の世帯主が親から子に変わった。", "同じ家のまま、世帯を分けることにした。"], ["juki"], ["15日以内"]),
    K("kokuho", 1, "14日以内", "shicho", "国民健康保険に入る届け", "役所への届け出によくある日数です。", "被保険者の資格を取得した者があるときは、…世帯主は、十四日以内に、…届書を…提出しなければならない。",
      "会社の健康保険をやめて国民健康保険に入るときは、世帯主が14日以内に届け出ます（国民健康保険法施行規則 第3条）。",
      ["会社を辞め、会社の健康保険をやめた。国民健康保険に入る届けを出す。", "勤め先の健康保険をぬけて、国民健康保険に入る届け。"], ["kokuho"], ["20日以内"]),
    K("ninkei", 1, "20日以内", "hoka", "健康保険の任意継続", "国民健康保険の届けより少し長い日数です。", "被保険者の資格を喪失した日から二十日以内にしなければならない。",
      "会社を辞めたあとも会社の健康保険を続ける任意継続の申出は、資格を失った日から20日以内です（健康保険法 第37条）。",
      ["会社を辞めたが、会社の健康保険を自分で続けたい（任意継続）。", "退職後に、それまでの健康保険を任意継続する申出。"], ["kenkohoken"], ["14日以内"], "申出"),
    K("shako", 1, "15日以内", "hoka", "車庫の場所の変更", "車の届け出は、15の数が多いです。", "変更した日から十五日以内に、…警察署長に、…届け出なければならない。",
      "車の保管場所（車庫）の位置を変えたときは、変えた日から15日以内に警察署長に届け出ます（自動車の保管場所の確保等に関する法律 第7条）。",
      ["住所はそのままで、車をとめる車庫の場所だけ変えた。", "車の保管場所（車庫）を別の駐車場に移した。"], ["hokan"], ["14日以内"]),
    K("junkakutei", 1, "4か月以内", "zeimu", "亡くなった人の所得税の申告", "相続の放棄より1か月長いです。", "相続の開始があつたことを知つた日の翌日から四月を経過した日の前日までに、…申告書を提出しなければならない。",
      "年の途中で亡くなった人の所得税の申告（準確定申告）は、相続人が相続を知った日の翌日から4か月以内に出します（所得税法 第125条）。",
      ["年の途中で亡くなった親の、その年の所得税を相続人が申告する。", "亡くなった人の所得税の申告（準確定申告）。"], ["shotoku"], ["3か月以内"], "申告"),
    K("sozokuzei", 1, "10か月以内", "zeimu", "相続税の申告", "いちばん長い期限です。", "相続の開始があつたことを知つた日の翌日から十月以内に…申告書を…提出しなければならない。",
      "相続税の申告は、相続を知った日の翌日から10か月以内です（相続税法 第27条）。",
      ["親から相続した財産が多く、相続税の申告をする。", "相続税がかかる人の、相続税の申告。"], ["sozoku"], ["4か月以内"], "申告"),
    // ---- むずかしい（似た届け出・例外） ----
    K("shussei-gai", 2, "3か月以内", "shicho", "国外で生まれた子の出生届", "国外のときは、国内より長くなります。", "出生の届出は、十四日以内（国外で出生があつたときは、三箇月以内）に…",
      "国外で生まれた子の出生届は、3か月以内です。国内なら14日以内です（戸籍法 第49条）。",
      ["日本人の夫婦の子が外国で生まれた。出生届を出す。", "海外に住む日本人に子が生まれたときの出生届。"], ["koseki"], ["14日以内"]),
    K("shibo-gai", 2, "3か月以内", "shicho", "国外での死亡の届出", "国外のときは、国内より長くなります。", "国外で死亡があつたときは、その事実を知つた日から三箇月以内…",
      "国外での死亡の届出は、死亡を知った日から3か月以内です。国内なら7日以内です（戸籍法 第86条）。",
      ["家族が外国で亡くなった。死亡届を出す。", "海外旅行中に亡くなった家族の死亡届。"], ["koseki"], ["7日以内"]),
    K("shizan", 2, "7日以内", "shicho", "死産届", "死亡届と同じ日数です。", "死産の届出は、…死産後七日以内に…届け出なければならない。",
      "妊娠4か月（12週）以後の死産の届出は、死産後7日以内です（死産の届出に関する規程 第2条・第4条）。",
      ["妊娠5か月で死産となった。死産届を出す。", "妊娠4か月以後に死産したときの死産届。"], ["shizan"], ["14日以内"]),
    K("ninchi", 2, "10日以内", "shicho", "認知の裁判の届出", "裁判が決まってからの届け出は、短めです。", "裁判が確定した日から十日以内に、裁判の謄本を添附して、その旨を届け出なければならない。",
      "認知の裁判が確定したら、訴えた人が確定の日から10日以内に届け出ます（戸籍法 第63条）。",
      ["裁判で子の認知が決まった（確定した）。その届け出をする。", "認知を求める裁判が確定したあとの届け出。"], ["koseki"], ["14日以内"]),
    K("rikon-saiban", 2, "10日以内", "shicho", "裁判の離婚の届出", "認知の裁判と同じ決まりを使います。", "第六十三条の規定は、離婚又は離婚取消の裁判が確定した場合にこれを準用する。",
      "裁判で離婚が確定したら、訴えた人が確定の日から10日以内に届け出ます（戸籍法 第77条が第63条を準用）。",
      ["裁判で離婚が決まった（確定した）。離婚届を出す。", "離婚の裁判が確定したあとの離婚の届け出。"], ["koseki"], ["7日以内"]),
    K("henko-toroku", 2, "15日以内", "hoka", "車の住所の変更登録", "車庫の変更と同じ日数です。", "住所…に変更があつたときは、その事由があつた日から十五日以内に、…変更登録の申請をしなければならない。",
      "登録した車の持ち主の住所が変わったら、15日以内に変更登録を申請します（道路運送車両法 第12条）。",
      ["引っ越して、車の持ち主の住所が変わった。車の登録を変える。", "車の所有者の住所が変わったときの変更登録。"], ["sharyo"], ["14日以内"], "申請"),
    K("nenkin", 2, "14日以内", "shicho", "国民年金の種別変更", "役所への届け出によくある日数です。", "当該事実があつた日から十四日以内に、…届書を市町村長に提出することによつて行わなければならない。",
      "会社員（第2号）をやめて第1号になるときの国民年金の種別変更の届けは、14日以内です（国民年金法施行規則 第6条の2）。",
      ["会社を辞めて、国民年金の第2号から第1号に変わる。", "勤め先の厚生年金をぬけて、国民年金の第1号になる届け。"], ["nenkin"], ["20日以内"]),
    K("inu-henko", 2, "30日以内", "shicho", "犬の住所変更・死亡の届け", "犬の登録と同じ日数です。", "犬が死亡したとき又は犬の所在地…を変更したときは、三十日以内に、…届け出なければならない。",
      "登録した犬が死んだときや、犬の居場所を変えたときは、30日以内に届け出ます（狂犬病予防法 第4条第4項）。",
      ["登録してある飼い犬といっしょに、ほかの市へ引っ越した。", "登録してある飼い犬が死んだ。そのことを届け出る。"], ["kyokenbyo"], ["14日以内"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv, date) => KINDS.filter((k) => k.lv === lv && (!date || !k.since || k.since <= date)).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "shussei|2026-11-18:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], src: k.src.map((s) => SRC[s]), ...p };
  }
  // 同じ問題かを見分ける鍵（種類・言い方・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0, date), 2), n = pickN(R, kindsOf(1, date), 2), h = pickN(R, kindsOf(2, date), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）
  // 上級は前の日の上級と同じ種類を避ける。種類を毎週決める順でならべ、半分ずつ1日おきに交代する（前の日と同じ半分は使わない）。
  // 前のやり方（日付だけで3つ引く）では上級の約半分が前の日と同じ種類だった（2026-12-22 おもしろさの見直し）。2026-12-24 より前の日は前のやり方のまま（過去の日は変えない）。
  const NEW_HARD = "2026-12-24";
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2, date).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date < NEW_HARD) return hardOld(date);
    const dh = dailyTags(date)[4].split("|")[0], n = Math.floor(Date.parse(date + "T00:00:00Z") / 864e5);
    const all = pickN(rng(seedOf("hardhalf:" + Math.floor(n / 14))), kindsOf(2, date).slice(), 99), cut = Math.ceil(all.length / 2);
    const mine = (n % 2 ? all.slice(cut) : all.slice(0, cut)).filter((x) => x !== dh), other = all.filter((x) => x !== dh && !mine.includes(x));
    const R = rng(seedOf("hard:" + date)), h = pickN(R, mine, 3);
    if (h.length < 3) h.push(...pickN(R, other, 3 - h.length));
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const TDK = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, LEVELS, ORGS: LEVELS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = TDK; else root.TDK = TDK;
})(typeof self !== "undefined" ? self : this);
