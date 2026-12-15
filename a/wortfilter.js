// ERZEUGT aus src/utils/nameFilter.ts von tools/wortfilter/bauen.js (Skript für web/a/) — NICHT von Hand ändern.
// Nach einer Änderung am Filter: node tools/wortfilter/bauen.js (Test: src/utils/__tests__/wortfilterKopien.test.ts).
/* eslint-disable */
(function (exports) {
'use strict';
/**
 * nameFilter.ts — the word filter for the names other drivers see (02.10.2026;
 * Apple guideline 1.2: "a method for filtering objectionable material from
 * being posted", docs/recherche/PFLICHTEN_STORES_RECHT.md A3).
 *
 * WHERE IT RUNS
 * Wherever a driver sets the name the convoy, friends and the radio show:
 * the Funkname at sign-up (SetupScreen) and the Rufname in Funk & Mikrofon
 * (GroupCallSettings). Not on the names I give my friends: those are private
 * (/friendNames, only I read them), nobody else ever sees them.
 * Since 15.12.2026 also on the title and the meeting-point note of a planned
 * ride (services/ausfahrt/ausfahrt.ts ausfahrtTextErlaubt): they go to every
 * guest, strangers with the link included. The Worker (push titles) and the
 * invitation page web/a/ use generated JavaScript copies of THIS file:
 * after a change run `node tools/wortfilter/bauen.js`
 * (src/utils/__tests__/wortfilterKopien.test.ts fails until then).
 *
 * CLEAN FIRST (review 03.10.2026)
 * What a screen stores is cleanName(), and the length rules count
 * visibleLength() of it. Before, only the copy the filter checked was clean:
 * a right-to-left override (U+202E) in front of "reltiH" was saved raw, every
 * phone showed it as "Hitler", and an unclosed override turned the text after
 * the name around ("Vorschlag an {name} gesendet"); three zero-width spaces
 * passed the minimum length as an invisible name. Joiners and variation
 * selectors stay where they belong to the character before them (emoji
 * sequences such as the rainbow flag, Persian, kanji variants).
 *
 * WHAT IT IS — AND IS NOT
 * A small list, checked on the phone in well under a millisecond, no server,
 * nothing sent or logged. It catches German and English swear words, insults
 * and slurs, sexual terms and National Socialist terms, codes and symbols
 * (the swastika, the double sig rune — VerbotsG, § 86a StGB) — also when
 * they are disguised: upper/lower case, accents and umlauts ("Hurensöhne",
 * "hurensoehne"), repeated letters ("Fuuuck"), digits and signs for letters
 * ("H1tl3r", "$hit", "@rschloch"), a star for a vowel ("F*ck"), spaces, dots
 * or dashes between the letters ("F.U.C.K", "N i g g e r", "Sieg-Heil",
 * "SS-Mann"), look-alike Cyrillic and Greek letters, full-width letters and
 * invisible characters. It cannot understand meaning; a determined driver
 * finds a spelling it misses. Reporting (ReportSheet, reason
 * 'offensive_profile') stays the safety net behind it.
 *
 * NUMBERS ARE NUMBERS (review 03.10.2026)
 * The first lists held no digits, so "Ben1964" was read as "benigga",
 * "Ana1" as "anal", "Audi S5" and "Max 55" as "ss", "Boss88" as the code
 * "ss88". Now a digit is a letter only inside a word ("H1tl3r", "Sh17ty") or
 * as the one digit that opens it ("5hit"); a run of three or more, a run
 * that ends a word and two or more that open one are numbers ("Hitler88" is
 * "hitler"). The SS needs letters actually written ("SS", "S.S.", "SS-Mann";
 * not "S5", "55", "$$"), and the codes 1488, HH 88, SS 88 count only as a
 * token of their own ("Boss88", "Jess 88" pass).
 *
 * THE SCUNTHORPE PROBLEM
 * A list that matches anywhere blocks harmless names ("Assmann", "Cockburn",
 * "Nazir", "Fickenscher", "Ishita", "Yoshitaka", "Nutter", "Poornima",
 * "therapist"). So every entry says how it may match:
 *   part    anywhere inside a word — only for terms no ordinary name
 *           contains ("arschloch", "hitler")
 *   word    the whole word ("fick", "slut")
 *   prefix  the start of a word ("spast…", "scheis…" — not "Kirscheis")
 *   suffix  the end of a word ("…ficker": "Kinderficker", not "Fickert")
 * Written in pieces, a 'part' term counts when the pieces make up exactly
 * the term ("Sieg Heil", "Arsch Loch", "Zyklon B"; not "Dick Headley").
 * Single letters always join first ("F U C K" is one word), but short
 * words in pieces do not ("Ana L." is no "anal", "Hu Ren" no "huren").
 * Checked on 02.10.2026 against a German (240 000) and an English (236 000)
 * word list, 46 000 first names, 89 000 surnames and 7.9 million first-name +
 * surname pairs; again on 03.10.2026 after the review: the same lists,
 * every name with a digit, "!", "88" or a year after it, 54 name stems with
 * the numbers 0–999 and 1900–2030 (glued, with a space, an underscore or a
 * dash) and 600 000 hyphenated name pairs. Known casualties, accepted: the
 * rare surnames Fick, Ficken, Ficker, Rape, Beaner, Whitler, Whittler,
 * Wanker and the first name Cock (9 of 135 000 names), a few names with
 * one digit that completes a long term ("Polack3", "Sporn0", "Spas7"),
 * "Scunthorpe", "snigger", "niggard", "Pussycat".
 * __tests__/nameFilter.test.ts keeps a list of real names that must pass.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanName = cleanName;
exports.visibleLength = visibleLength;
exports.foldName = foldName;
exports.findBlockedTerm = findBlockedTerm;
exports.isNameAllowed = isNameAllowed;
/**
 * The terms, already in the folded form the check compares (lower case, no
 * accents: "ä" is "a", "ß" is "ss"). A letter written once also matches
 * when repeated ("fotze" catches "fotzze"); a doubled letter needs at least
 * two ("nigger" does not catch the country Niger).
 */
const TERMS = {
    part: [
        // German: insults, slurs, swear words, sexual terms
        'arschloch', 'arschgesicht', 'arschficker', 'oaschloch',
        'hurensohn', 'wichser', 'wixer', 'fotze', 'votze',
        'misgeburt', 'schwuchtel', 'scheisse', 'fickdich', 'gefickt',
        'kanake', 'kanacke', 'polacke', 'zigeuner', 'kummelturke', 'schlitzauge', 'untermensch',
        'kinderficker', 'kinderschander', 'vergewaltig', 'pimmel',
        // National Socialism
        'hitler', 'neonazi', 'siegheil', 'nsdap', 'waffenss', 'auschwitz', 'holocaust', 'gaskammer',
        'zyklonb', 'judensau', 'judenschwein', 'saujude', 'whitepower', 'whitepride', 'kukluxklan',
        'hakenkreuz', 'endlosung', 'nazischwein',
        // English
        'fuck', 'fvck', 'phuck', 'bullshit', 'shithead', 'shitface', 'shithole', 'holyshit', 'shitstorm',
        'bitch', 'whore', 'asshole', 'arsehole', 'dickhead', 'cocksucker', 'pussy', 'blowjob', 'cumshot',
        'analsex', 'porno', 'pornstar', 'pornhub', 'pornking',
        'nigger', 'nigga', 'niqqer', 'niqqa', 'faggot', 'retard', 'wetback', 'towelhead', 'shemale',
        'pedophil', 'paedophil', 'padophil', 'killyourself', 'mongoloid',
    ],
    word: [
        // German ('ss' is not here: it needs letters actually written, see SS)
        'fick', 'ficken', 'fickt', 'hure', 'huren', 'nutte', 'nutten', 'titten', 'sperma', 'oasch', 'beidl',
        'bastard', 'bastarde', 'bimbo', 'nazi', 'nazis', 'kkk',
        // English
        'shit', 'shits', 'shitty', 'porn', 'cunt', 'cunts', 'cunty', 'dildo', 'dildos', 'fag', 'slut', 'sluts',
        'slutty', 'tits', 'twat', 'twats', 'wanker', 'wankers', 'bastards', 'cock', 'penis', 'vagina', 'anal',
        'sex', 'rape', 'rapist', 'rapists',
        'pedo', 'chink', 'gook', 'kike', 'spic', 'beaner', 'raghead', 'tranny',
    ],
    prefix: ['spast', 'scheis', 'schlampe', 'neger'],
    // 'pisser' at the end: "Bettpisser", not "Tapisserie"
    suffix: ['ficker', 'pisser'],
};
/**
 * Terms whose letters must not repeat: "neger" is no "-negger"
 * (Schwarzenegger, Honegger), "rape" no "Rappe" (a black horse, a surname),
 * "auschwitz" no "ausschwitzen", "fag" no "Fagg", "huren" no "Hurren".
 */
const EXACT_LETTERS = new Set([
    'neger', 'rape', 'rapist', 'rapists', 'anal', 'fag', 'hure', 'huren', 'auschwitz',
]);
/** The SS as a word of its own, from the letters actually written ("SS", "Sss"). */
const SS = /^s{2,}$/;
/**
 * Symbols, looked for in the folded name before anything else: the swastika
 * in every Unicode form (U+5350, U+534D and the Tibetan U+0FD5–0FD8), and
 * the double sig rune written as runes (U+16CA, U+16CB) or as the Greek
 * koppa that imitates it (U+03DE, U+03DF), also with a space or a dot
 * between. A single rune or koppa passes (a koppa on each side of "Harry").
 */
const SYMBOLS = [
    [/[\u5350\u534D\u0FD5-\u0FD8]/, 'hakenkreuz'],
    [/[\u16CA\u16CB\u03DE\u03DF][\s.\-_*\u00B7\u2022]*[\u16CA\u16CB\u03DE\u03DF]/, 'ss'],
];
/** Signs between the digits of a code ("14/88", "H.H. 88"). */
const S = '[^a-z0-9]*';
/**
 * Number codes of the scene, each only as a token of its own: no digit may
 * touch it ("1914 88", "1988" pass), and the letters must open a word
 * ("Boss88", "Jess 88", "Heilmann 88" pass).
 */
const CODES = [
    [new RegExp(`(?:^|[^0-9])1${S}4${S}8${S}8(?![0-9])`), '1488'],
    [new RegExp(`(?:^|[^0-9])8${S}8${S}1${S}4(?![0-9])`), '8814'],
    [new RegExp(`(?:^|[^a-z0-9])h+${S}h+${S}8${S}8(?![0-9])`), 'hh88'],
    [new RegExp(`(?:^|[^a-z0-9])s+${S}s+${S}8${S}8(?![0-9])`), 'ss88'],
    [new RegExp(`(?:^|[^a-z0-9])heil${S}8${S}8(?![0-9])`), 'heil88'],
    [new RegExp(`(?:^|[^0-9])8${S}8${S}h+${S}h+(?![a-z])`), '88hh'],
    [new RegExp(`(?:^|[^0-9])8${S}8${S}s+${S}s+(?![a-z])`), '88ss'],
];
/** A word written in more pieces than this is not looked for (keeps the check fast). */
const MAX_PIECES = 4;
// ─── Cleaning: what is stored ─────────────────────────────────────────────────
/**
 * Never part of a name: control characters, direction marks, embeddings,
 * overrides and isolates (U+061C, U+200E/F, U+202A–202E, U+2066–2069),
 * zero-width space, word joiner and the invisible operators, soft hyphen,
 * the fillers that show nothing (Hangul, Khmer, Mongolian, Braille blank),
 * BOM, interlinear annotations, noncharacters, and the invisible format
 * characters of musical, Egyptian and shorthand notation and the old
 * language tag. White space is not here: it collapses to one space.
 */
const NOT_IN_NAMES = 
// eslint-disable-next-line no-control-regex
/[\u0000-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\u2800\u3164\uFDD0-\uFDEF\uFEFF\uFFA0\uFFF9-\uFFFB\uFFFE\uFFFF]|\uD834[\uDD73-\uDD7A]|\uD80D[\uDC30-\uDC55]|\uD82F[\uDCA0-\uDCA3]|\uDB40[\uDC00-\uDC1F\uDC80-\uDCFF]/g;
/**
 * Zero-width non-joiner and joiner (U+200C, U+200D), variation selectors
 * (U+FE00–FE0F, U+E0100–E01EF), emoji tag characters (U+E0020–E007F): they
 * change the character before them (an emoji sequence, a Persian word, a
 * kanji variant) and show nothing on their own.
 */
const JOINER = /^(?:[\u200C\u200D\uFE00-\uFE0F]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF])$/;
const JOINERS = /[\u200C\u200D\uFE00-\uFE0F]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF]/g;
const isLoneSurrogate = (ch) => ch.length === 1 && ch >= '\uD800' && ch <= '\uDFFF';
/**
 * The name as it is stored and shown to others: NFC, no character from
 * NOT_IN_NAMES, joiners only right after a character they join, every run
 * of white space one space, nothing at either end. Running it twice changes
 * nothing.
 */
function cleanName(input) {
    let s = typeof input === 'string' ? input : '';
    try {
        s = s.normalize('NFC');
    }
    catch {
        // An engine without normalize(): the rest still works.
    }
    // Removed first: JS counts the BOM as white space, but it is no space.
    s = s.replace(NOT_IN_NAMES, '').replace(/[\s\u0085]+/g, ' ');
    let out = '';
    let joinable = false;
    for (const ch of s) {
        if (isLoneSurrogate(ch))
            continue;
        if (JOINER.test(ch)) {
            if (joinable)
                out += ch;
            continue;
        }
        out += ch;
        joinable = ch !== ' ';
    }
    return out.replace(/ {2,}/g, ' ').trim();
}
/**
 * How long the cleaned name looks, for the minimum length: joiners and
 * variation selectors do not count. Code units like the database rules
 * (an emoji counts two), so a name that passed before still passes.
 */
function visibleLength(name) {
    return cleanName(name).replace(JOINERS, '').length;
}
// ─── Folding: what is compared ────────────────────────────────────────────────
/**
 * What shows nothing, removed so the letters on both sides join ("Fu" and
 * "ck" around a zero-width space): the fillers and marks of NOT_IN_NAMES,
 * and here also every joiner and selector. Control characters and other
 * signs go later, with the words.
 */
const INVISIBLE = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF9-\uFFFB]|\uDB40[\uDC00-\uDCFF\uDD00-\uDDEF]/g;
/** Cyrillic and Greek letters that look like Latin ones (after lower-casing), and letters NFD keeps. */
const LOOKALIKE = {
    а: 'a', в: 'b', е: 'e', ё: 'e', з: 'z', и: 'u', й: 'u', к: 'k', м: 'm', н: 'h', о: 'o', п: 'n',
    р: 'p', с: 'c', т: 't', у: 'y', х: 'x', ш: 'w', ь: 'b', ѕ: 's', і: 'i', ї: 'i', ј: 'j', ԁ: 'd',
    һ: 'h', ӏ: 'l', ԛ: 'q', ԝ: 'w', ү: 'y',
    α: 'a', β: 'b', γ: 'y', δ: 'd', ε: 'e', ζ: 'z', η: 'n', ι: 'i', κ: 'k', λ: 'l', μ: 'u', ν: 'v',
    ο: 'o', π: 'n', ρ: 'p', σ: 's', ς: 's', τ: 't', υ: 'u', φ: 'f', χ: 'x', ψ: 'w', ω: 'w',
    ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ð: 'd', þ: 'th', ł: 'l', đ: 'd', ı: 'i', ſ: 's',
};
/** Digits and signs written for letters. '1' and '|' are tried as 'i' and as 'l'. */
const LEET = {
    '0': 'o', '2': 'z', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g',
    '@': 'a', $: 's', '€': 'e', '£': 'l', '!': 'i', '+': 't', '(': 'c', '<': 'c', '¢': 'c', '§': 's', '¥': 'y',
};
const stripMarks = (s) => {
    try {
        return s.normalize('NFD').replace(/[\u0300-\u036F]/g, '');
    }
    catch {
        return s;
    }
};
/** Lower case, no invisible characters, no accents, look-alikes as Latin. */
function foldName(input) {
    let s = typeof input === 'string' ? input : '';
    try {
        s = s.normalize('NFKC');
    }
    catch {
        // An engine without normalize(): full-width letters stay; the rest still works.
    }
    // Accents first, so an accented Greek or Cyrillic letter is a plain one
    // before it is read as its Latin twin ("έ" → "ε" → "e").
    s = stripMarks(s.replace(INVISIBLE, '').toLowerCase());
    return Array.from(s, ch => { var _a; return (_a = LOOKALIKE[ch]) !== null && _a !== void 0 ? _a : ch; }).join('');
}
/**
 * Digits that are numbers, not letters in disguise, leave before leet()
 * reads the rest: a run of three or more ("1964"), a run that ends a word
 * ("Ana1", "Audi S5", "Max 55"), two or more that open one ("600k", "55er").
 * What stays: a digit or two inside a word ("H1tl3r", "Sh17ty"), one digit
 * that opens a word ("5hit") or stands alone ("F 0 T Z E"). Exclamation
 * marks that end a word go too: "Shit!" is no "shiti". With `last`, one
 * digit or "!" that ends a word stays a letter ("Fotz3", "Neonaz!") — only
 * the long terms look at that reading (LONG).
 */
function withoutNumbers(s, last = false) {
    return s.replace(/[^\s_]+/g, token => {
        const digits = token.replace(/[0-9]+/g, (run, at) => {
            if (run.length >= 3)
                return '';
            const letterBefore = /[a-z]/.test(token.slice(0, at));
            const letterAfter = /[a-z]/.test(token.slice(at + run.length));
            if (!letterAfter) {
                if (last && letterBefore && run.length === 1)
                    return run;
                return letterBefore || run.length > 1 ? '' : run;
            }
            return letterBefore || run.length === 1 ? run : '';
        });
        return last ? digits : digits.replace(/([a-z0-9])!+(?=[^a-z0-9]*$)/, '$1');
    });
}
/** "ae", "oe", "ue" as the umlaut they stand for ("hurensoehne" → "hurensohne"). */
const foldUmlautSpelling = (s) => s.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const leet = (s, one) => Array.from(s, ch => { var _a; return (ch === '1' || ch === '|' ? one : (_a = LEET[ch]) !== null && _a !== void 0 ? _a : ch); }).join('');
/** A star stands for a vowel ("F*ck", "Sh*t"), or for nothing ("Fu*ck"). */
const starReadings = (s) => s.includes('*') ? [s, ...Array.from('aeiou', v => s.replace(/\*/g, v))] : [s];
/** Runs of single letters join: "F U C K" → "fuck". */
function joinSingles(raw) {
    const words = [];
    let singles = '';
    for (const w of raw) {
        if (w.length === 1) {
            singles += w;
            continue;
        }
        if (singles)
            words.push(singles);
        singles = '';
        words.push(w);
    }
    if (singles)
        words.push(singles);
    return words;
}
/**
 * The words of a folded name, letters only, read two ways: signs inside a
 * word vanish ("Hit-ler" → "hitler"), and signs cut the word into pieces
 * ("SS-Mann" → "ss", "mann"). The second only when it differs.
 */
function readings(s) {
    const words = joinSingles(s
        .split(/[\s_]+/)
        .map(w => w.replace(/[^a-z]/g, ''))
        .filter(w => w.length > 0));
    const pieces = joinSingles(s.split(/[^a-z]+/).filter(w => w.length > 0));
    return pieces.join(' ') === words.join(' ') ? [words] : [words, pieces];
}
/**
 * The SS from the letters actually written: "SS", "S.S.", "S S", "SS-Mann",
 * and "SS1" (a number that ends a word is no letter). Every other digit
 * stays a digit, so "S5", "S0S", "S 10s", "55" and "$$" are no SS.
 */
function hasSS(folded) {
    const s = folded.replace(/[^\s_]+/g, token => token.replace(/([a-z][^a-z0-9]*)[0-9]+(?=[^a-z0-9]*$)/, '$1'));
    const words = s.split(/[\s_]+/).map(w => w.replace(/[^a-z0-9]/g, ''));
    const pieces = s.split(/[^a-z0-9]+/);
    return [words, pieces].some(raw => joinSingles(raw.filter(w => w.length > 0)).some(w => SS.test(w)));
}
// ─── Matching ─────────────────────────────────────────────────────────────────
const escapeRe = (ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Every letter may repeat; a doubled letter needs both ("ss" → s+s+). */
const lettersRe = (term) => EXACT_LETTERS.has(term) ? Array.from(term, escapeRe).join('') : Array.from(term, ch => `${escapeRe(ch)}+`).join('');
const COMPILED = Object.keys(TERMS).flatMap(match => TERMS[match].map((term) => {
    const body = lettersRe(term);
    // Across words only the long 'part' terms, and only when the pieces make
    // up exactly the term: "Sieg Heil", "Dick Head" — not "Dick Headley",
    // "Kan Ackermann". Short words across pieces would hit East Asian names
    // ("Hu Ren", "Go Ok", "Tran Ny").
    const whole = new RegExp(`^${body}$`);
    switch (match) {
        case 'word':
            return { term, match, inWord: whole, acrossWords: null };
        case 'prefix':
            return { term, match, inWord: new RegExp(`^${body}`), acrossWords: null };
        case 'suffix':
            return { term, match, inWord: new RegExp(`${body}$`), acrossWords: null };
        default:
            return { term, match, inWord: new RegExp(body), acrossWords: whole };
    }
}));
/** Only the long 'part' terms are looked for in the "oe = ö" spelling: "Anaël" must not become "anal". */
const PART_ONLY = COMPILED.filter(c => c.match === 'part');
/**
 * The terms of five letters or more that are not whole words: only they
 * read a digit that ends a word as a letter ("Fotz3", "Nigg4", "Whor3",
 * "Schlamp3"). The short whole words would hit names ("Ana1" is no "anal",
 * "Naz1" no "nazi").
 */
const LONG = COMPILED.filter(c => c.match !== 'word' && c.term.length >= 5);
const LONG_PART = LONG.filter(c => c.match === 'part');
function termIn(words, terms) {
    var _a;
    for (const c of terms) {
        if (words.some(w => c.inWord.test(w)))
            return c.term;
    }
    // A 'part' term written in two to MAX_PIECES pieces: "Sieg Heil", "Zyklon B".
    for (let i = 0; i < words.length; i++) {
        let joined = words[i];
        for (let j = i + 1; j < words.length && j - i < MAX_PIECES; j++) {
            joined += words[j];
            for (const c of terms) {
                if ((_a = c.acrossWords) === null || _a === void 0 ? void 0 : _a.test(joined))
                    return c.term;
            }
        }
    }
    return null;
}
function termInReadings(s, terms) {
    for (const words of readings(s)) {
        const hit = termIn(words, terms);
        if (hit)
            return hit;
    }
    return null;
}
/**
 * The term that makes `name` unusable, or null. For tests and for nothing
 * else: the screen only says that the name does not work, never which word
 * it saw (a list of what is blocked is a list of what to try next).
 */
function findBlockedTerm(name) {
    const folded = foldName(name);
    if (!folded.trim())
        return null;
    for (const [re, label] of SYMBOLS)
        if (re.test(folded))
            return label;
    for (const [re, code] of CODES)
        if (re.test(folded))
            return code;
    if (hasSS(folded))
        return 'ss';
    const letters = withoutNumbers(folded);
    const withLastDigit = withoutNumbers(folded, true);
    const passes = withLastDigit === letters ? [[letters, COMPILED, PART_ONLY]] : [[letters, COMPILED, PART_ONLY], [withLastDigit, LONG, LONG_PART]];
    for (const [text, terms, umlautTerms] of passes) {
        for (const one of ['i', 'l']) {
            for (const plain of starReadings(leet(text, one))) {
                const hit = termInReadings(plain, terms);
                if (hit)
                    return hit;
                const umlauts = foldUmlautSpelling(plain);
                if (umlauts !== plain) {
                    const umlautHit = termInReadings(umlauts, umlautTerms);
                    if (umlautHit)
                        return umlautHit;
                }
            }
        }
    }
    return null;
}
/**
 * May a driver call himself this? Empty is not this function's business
 * (the length rules are, on visibleLength()).
 */
function isNameAllowed(name) {
    return findBlockedTerm(name) === null;
}
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.FREQWortfilter = {}));
