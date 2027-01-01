# Natural Japanese: sources and audit

Goal: Japanese that sounds like a person, not word-for-word translation
(no Chinese-style kanji strings, no textbook-only register).

## Reference sources (consulted, not bulk-copied)

- **Tatoeba** — example-sentence corpus with Japanese/Spanish pairs;
  downloads page: https://tatoeba.org/en/downloads
  Sentences are CC BY 2.0 FR (a subset CC0); Tanaka Corpus portion is
  public domain. If sentences are imported in future, attribute Tatoeba
  and keep per-sentence licence/author where required. Prefer proofread
  sentences; unproofread ones can be unnatural.
- **JMdict / EDRDG** — Japanese-multilingual dictionary (readings, senses,
  usage tags incl. honorific). Project:
  https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project
  Licence: CC BY-SA 4.0 under the EDRDG General Dictionary Licence;
  attribution required, share-alike for distributed adaptations.
  Spanish glosses in JMdict are under separate compilers' copyright, so
  this repo writes its own Spanish glosses and only cross-checks readings.
- **NHK WORLD-JAPAN Easy Japanese** — native-produced lessons (48
  conversation + grammar lessons, keigo episodes in Easy Japanese for
  Work): https://www.nhk.or.jp/nhkworld/lesson/en/lessons/ and
  https://www.nhk.or.jp/nhkworld/en/shows/category/28/
  Used as register/usage reference only; NHK text/audio is not copied.

## Audit rules applied (2027-01-01)

1. Semantic frames only: generated phrases restrict noun/verb combos
   (no "quiero hoy", no "dormir sushi"); animate います vs inanimate
   あります; destination に, object を, liked thing が.
2. Full sentences, not fragments: e.g. 好きな食べ物は寿司です,
   日本に家族がいます, その言葉はまだ知りません.
3. Register pairs: polite です/ます plus casual タメ口 variants with
   particle omission, ね/よ/かな and contractions 〜てる/〜ちゃう/〜なきゃ;
   keigo split sonkeigo/kenjōgo/teineigo.
4. Own-family humble forms (母 はは, 妻 つま) are not used for others;
   shop-only いらっしゃいませ is labelled as such in lessons.
5. Kana-first display for learners; kanji shown with readings, never
   long kanji compounds without kana support.
