# X-MedVQA

Explainable retrieval-augmented medical visual question answering.

<!-- Final-year project, BS Computer Science, Emerson University Multan.
Group 09. Supervisor: Dr Shahzad Sarwar Bhatti.

- Ayesha Saleem — model, retrieval, explainability
- Muhammad Ali — backend, authentication, database

This is a research prototype for study and demonstration. It is not a
diagnostic tool and must not be used for clinical decisions. -->

## What we are studying

Medical visual question answering asks a model to answer a question about a
medical image, for example whether the kidneys in an MRI scan look healthy.
A vision-language model on its own has to rely only on what it learned during
pretraining. Our question is simple: does giving the model retrieved medical
evidence at answer time make its answers more accurate, and can we show where
each answer came from?

We test this on SLAKE, a medical VQA dataset. All numbers below are on the
full English validation split, 1,053 questions over 96 images.

## Results so far

| Version    | What changed                                               | Accuracy |
| ---------- | ---------------------------------------------------------- | -------- |
| Phase 1    | Qwen2.5-VL-7B zero-shot, image and question only           | 52.5%    |
| Phase 2 v1 | Retrieval added for every question                         | 59.4%    |
| Phase 2 v2 | Visual questions routed away from case evidence            | 64.3%    |
| Phase 2 v3 | Selective routing, image-first yes/no with evidence rescue | 65.5%    |

Phase 2 v3 against Phase 1 is +13.0 percentage points, 95% CI +9.9 to +15.9
by paired image-cluster bootstrap.

Closed-question accuracy in v3 is 74.6% and yes/no accuracy is 75.4%.
The model abstains with "cannot determine" on 10.3% of questions instead of
guessing, and 99.8% of evidence-routed answers carry a citation to the
passage they used.

## How the retrieval works

The evidence corpus has 2,188 documents: 1,431 reference cases built from the
SLAKE training split and 757 chunks from 66 Wikipedia medical articles.

For each question:

1. BiomedCLIP embeds the question and the image, fused 0.65 question and
   0.35 image.
2. FAISS searches the corpus by meaning and BM25 searches it by keywords.
   Each returns 50 candidates.
3. Reciprocal Rank Fusion merges the two lists.
4. A MedCPT cross-encoder reranks the top 30.
5. Maximal Marginal Relevance picks the final passages so they are relevant
   and not near-duplicates of each other.

Routing decides whether evidence is used at all. Plane questions are answered
from the image only. Quantity and modality
questions get external knowledge only. Yes/no questions are tried image-first,
and evidence is brought in only when the model abstains.

The answering model is Qwen2.5-VL-7B-Instruct, 4-bit quantized, greedy
decoding. It is asked for the correct answer, a citation for any
evidence it used, and "cannot determine" when the image does not support an
answer.

<!-- ## Known limitations

- Validation was used to develop v1 to v3, so 65.5% is a development number.
  The test split is reserved for one final evaluation.
- Many validation questions share templates with training questions. Part of
  the retrieval gain may come from template familiarity, not only from
  medical knowledge. We state this wherever we report the result.
- The answering model is a general-purpose vision-language model, not a
  medical one.
- Fusion weights and routing rules are heuristics. They were not tuned by
  search, and we do not claim they are optimal. -->

<!-- ## Repository layout

```
ai/       model, retrieval and explainability work (notebooks, source, tests)
web/      backend and web application
shared/   API contract between the AI service and the web app
docs/     project documents
``` -->

## Status

Phase 1 baseline and Phase 2 retrieval are complete and evaluated.
Explainability work and the demonstration interface are in progress.
