# FlatRota Bot — NLP choice (24 Dec 2026)

Owner asked: find a working bot on GitHub, customize it for the app.

## Libraries researched (free, browser, no server/key)

| Library | License | Browser size | Fit |
|---|---|---|---|
| NLP.js (axa-group/nlp.js) | MIT | ~111KB minimal v4 bundle (docs/v4/webandreact.md); full ~3MB | Real intent classifier + entities, but English model does not know Hinglish; needs a build step (browserify/terser) and training at load |
| wink-nlp (winkjs/wink-nlp) | MIT | core ~10KB gz, but language model ~1MB+ | Tokenizer/POS/NER pipeline, English only, no intent classifier |
| compromise | MIT | ~260KB | English text parsing, no intent classification |
| natural | MIT | ~1MB, Node-oriented | TF-IDF/stemming, not browser-first |

## Decision (honest)

The actual library was **not bundled**: 111KB+ extra plus an English
model would slow the single-file premium app and still not understand
Hinglish ("mujhse pehle kisne saaf kia tha"). Instead the app
implements NLP.js's **approach** locally, customized for Flat Rota,
in a few KB inside `rota/index.html` (`botClassify`):

- Intent classification trained on example utterances per intent
  (Naive Bayes scoring, like NLP.js `addDocument` + `process`)
- Synonym canonicalisation (washroom→bathroom, ration→groceries,
  khana→menu, baari→turn, kiski→who, …)
- Fuzzy typo tolerance (edit distance against known vocabulary:
  setiing→setting, bathrom→bathroom)
- Entity extraction: duty type, person, past vs next
- Confidence threshold (0.45): below it the bot asks with clarifying
  chips instead of guessing a wrong answer
- Exact command branches (swap/away/done/remind/menu-add) still run
  first with confirmation/approval — the classifier never changes
  data by itself

## Bot behaviour rules (owner, 24 Dec 2026)

- Bot replies **only when @flatrota is mentioned**. Auto-join is off
  by default (one-time reset for existing profiles); it can be
  re-enabled in chat settings ("Bot can join chats on its own").
- Tone is mostly normal and helpful. Humour appears only sometimes
  and only where it fits (e.g. pending duty); settings, delete,
  help and confirmations are straight. No repeated openers.

## Tests

`test-bot-matrix.js` — real UI chat sends, iOS dark 390 + Android
light 360, including typo and unseen paraphrase cases.
