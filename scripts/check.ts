import { fold, matchesAnswer, matchesGloss } from "../src/lib/answers";
import { cases, grammar, sentences, verbs, vocab } from "../src/lib/data";
import { caseDrillItems, verbDrillItems } from "../src/lib/drills";
import { phoneticFromCode, transliterate } from "../src/lib/translit";

const failures: string[] = [];
function expect(cond: unknown, message: string) {
  if (!cond) failures.push(message);
}

expect(vocab.length === 939, `vocab ${vocab.length}`);
expect(grammar.length === 125, `grammar ${grammar.length}`);
expect(sentences.length === 558, `sentences ${sentences.length}`);
expect(
  sentences.some((item) => item.id === 87 && item.prompt.startsWith("Belka") && item.answer.includes("Белка")),
  "quiz row with prompt packed into answer",
);
expect(verbs.length === 77, `verbs ${verbs.length}`);
expect(cases.length === 5, `cases ${cases.length}`);
expect(vocab.some((item) => item.russian === "брюки" && !item.gender), "plural-only noun kept without gender");
expect(grammar.some((item) => /infer/i.test(item.note ?? "")), "inferred grammar note kept");

expect(fold("живёшь") === fold("живешь"), "yo/ye");
expect(fold("живе\u0301шь") === fold("живёшь"), "stress mark");
expect(matchesAnswer("живешь", "живёшь", true), "typed ye");
expect(matchesAnswer("zhivyosh'", "живёшь", true), "translit soft sign");
expect(matchesAnswer("segodnya", "Сегодня", true), "segodnya");
expect(matchesAnswer("привеt", "привет", true), "pending translit letter still matches");
expect(grammar.filter((item) => item.section === "7.12").length === 2, "both 7.12 boxes kept");
expect(new Set(grammar.map((item) => item.slug)).size === grammar.length, "grammar slugs unique");
expect(transliterate("privet") === "привет", `privet ${transliterate("privet")}`);
expect(transliterate("vrach") === "врач", `vrach ${transliterate("vrach")}`);
expect(transliterate("zhurnal") === "журнал", `zhurnal ${transliterate("zhurnal")}`);
expect(transliterate("moy") === "мой", `moy ${transliterate("moy")}`);
expect(transliterate("ty") === "ты", `ty ${transliterate("ty")}`);
expect(transliterate("moya") === "моя", `moya ${transliterate("moya")}`);
expect(transliterate("shchuka") === "щука", `shchuka ${transliterate("shchuka")}`);
expect(transliterate("s", true) === "s", "live hold s");
expect(transliterate("so", true) === "со", `live so ${transliterate("so", true)}`);
expect(transliterate("sha", true) === "ша", `live sha ${transliterate("sha", true)}`);
expect(phoneticFromCode("KeyQ") === "я" && phoneticFromCode("KeyW") === "ш", "yawert top");
expect(phoneticFromCode("KeyV") === "ж" && phoneticFromCode("KeyV", true) === "Ж", "zh on v");
expect(phoneticFromCode("KeyH") === "ч" && phoneticFromCode("KeyC") === "ц", "ch and ts");
expect(phoneticFromCode("BracketLeft") === "ю" && phoneticFromCode("BracketRight") === "в", "brackets");
expect(phoneticFromCode("Backquote") === "щ" && phoneticFromCode("Backslash") === "э", "extra");
expect(phoneticFromCode("Minus") === "ь" && phoneticFromCode("Equal") === "ъ", "signs");

expect(matchesAnswer("Как дела?", "Как дела? OR Как у тебя дела?"), "OR alternative");
expect(
  matchesAnswer(
    "Вова не любит читать рассказы. Он говорит, они неинтересные.",
    "Вова не любит читать рассказы. Он говорит, (что) они неинтересные.",
  ),
  "optional что",
);
expect(matchesAnswer("читала", "читал(а)"), "optional ending");
expect(matchesAnswer("читал", "читал(а)"), "without optional ending");

let self = 0;
for (const item of sentences) {
  if (!matchesAnswer(item.answer, item.answer, true)) {
    self += 1;
    if (self <= 8) failures.push(`sentence ${item.id} does not match itself: ${item.answer}`);
  }
}
expect(self === 0, `${self} sentences failed self-match`);

expect(matchesGloss("doctor", "physician; doctor"), "gloss doctor");
expect(matchesGloss("please", "1. please; 2. You're welcome! 3. Here you are."), "numbered gloss");
expect(matchesGloss("t shirt", "T-shirt; sport shirt"), "hyphen gloss");
expect(matchesGloss("tshirt", "T-shirt; sport shirt"), "closed hyphen");

const drills = caseDrillItems();
const prompts = drills.map((item) => `${item.prompt} => ${item.answers.join("|")}`);
expect(drills.some((item) => item.prompt.includes("газета") && item.answers.some((a) => fold(a) === fold("газеты"))), "plural газета");
expect(drills.some((item) => item.answers.includes("меня")), "accusative я");
expect(drills.some((item) => item.prompt.includes("мой") && item.answers.includes("моя")), "моя");
expect(drills.some((item) => item.prompt.includes("Москва") && item.answers.includes("Москве")), "Москве");
expect(!drills.some((item) => item.answers.includes("в") || item.answers.includes("на")), "preposition not an answer");
expect(drills.length > 100, `drill count ${drills.length}`);

const verbDrills = verbDrillItems();
expect(verbDrills.some((item) => item.answers.includes("знаю")), "знаю");
expect(verbDrills.some((item) => item.answers.includes("живёшь")), "живёшь");
expect(!verbDrills.some((item) => item.prompt.startsWith("идти") && item.kind === "past"), "no invented идти past");

if (failures.length) {
  console.error(failures.join("\n"));
  console.error("\nSample drills:\n" + prompts.slice(0, 25).join("\n"));
  process.exit(1);
}
console.log(`ok vocab ${vocab.length} grammar ${grammar.length} sentences ${sentences.length} verbs ${verbs.length}`);
console.log(`case drills ${drills.length} verb drills ${verbDrills.length}`);
