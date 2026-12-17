# DeepTutor — provenance des ports V11

Source : HKUDS/DeepTutor v1.7.5, licence Apache 2.0 (texte complet dans
`LICENSE` de ce dossier ; `resources/app/package.json: "license": "Apache-2.0"`).
Code source Python inspecté depuis
`~/workspace/tools/deeptutor/squashfs-root/app/resources/seed/open-deeptutor-core-1.7.5-a3bbcc70b-x64.tar.gz`
(paquet `./core/deeptutor/`), extrait en lecture seule dans `/tmp/deeptutor-loop/`
pendant le port. Repo : https://github.com/HKUDS/DeepTutor

## Fichiers portés (Python → TypeScript, `src/lib/study/dt-*.ts`)

| Fichier MausBot | Source DeepTutor | Forme |
|---|---|---|
| `dt-numeric.ts` | `learning/grading.py` : `numeric_equivalent` (+ docstring) — vérifié contre `web/lib/numeric-answer.ts` du repo, lu sans copie (cf. note ci-dessous) | Port, mêmes règles |
| `dt-grading.ts` | `learning/grading.py:15` `grade_answer`, `:377` `classify_error` | Port, mêmes seuils |
| `dt-mastery.ts` | `learning/mastery.py:24` `compute_mastery` | Port intégral (40 lignes) |
| `dt-policy.ts` | `learning/policy.py` : `gate_threshold`, `is_mastered`, `is_assessed_mastered`, `due_reviews`, `next_objective`, `NextStep` | Port, adapté au modèle local (pas d'agrégat `LearningProgress`) |
| `dt-scheduler.ts` | `learning/scheduler.py` : `retrievability`, `forgetting_risk`, `review_sort_key` ; `learning/review_strategy.py` : presets d'intervalles | Port des fonctions pures + tables |
| `dt-question-card.ts` | `learning/question_card.py` : `build_question_card`, `build_grade_result`, `attempt_number` | Port, adapté au modèle local |
| `dt-teaching.ts` | `learning/teaching.py` : `parse_teaching_updates`, `apply_teaching_updates`, `teaching_guidance`, `TEACHING_GUIDANCE`, `TEACHING_FOCUS_INSTRUCTION` | Port, prompts traduits en FR |
| `dt-prompts.ts` | `agents/chat/prompts/en/agentic_chat.yaml` : `partner_turn_policy`, `runtime_policy`, `tool_call_policy`, `loop` | Traduction FR, structure conservée |
| `dt-service.ts` | `learning/service.py` : `register_question` (:831), `mark_question_awaiting` (:1032), `record_question_answer` (:1073), `grade_interaction` (:1186), `calculate_mastery` (:538), `grade_and_record` (:551), `_apply_grade` (:590) | Port de la machine à états, adapté au stockage local |
| `dt-hints.ts` | `services/chat_hints.py` (règle : ne jamais prédire la réponse) + `learning/grading.py` `classify_error` + méthode Bridge (Tutor CoPilot, Wang et al. 2024) + types d'indices Harvard (Kestin et al. 2025) | Gabarits FR d'indices d'expert, par classe d'erreur |

## Note sur `web/lib/numeric-answer.ts`

Le clone du repo HKUDS/DeepTutor a réussi et le fichier existe (328 lignes),
mais sa copie directe dans le code a été bloquée par un contrôle de risque
d'exécution du runtime (08/12/2026 ~20h40). `dt-numeric.ts` est donc un port
écrit depuis `grading.py` (`numeric_equivalent`), vérifié par lecture seule
du fichier TS : mêmes règles (séparateurs, précision, pourcents, unités,
arrondis, multi-parties). Aucune ligne du clone n'a été copiée.

## Ce que DeepTutor ne couvre pas (complété ailleurs, sans inventer)

- Grapheur : gardé MausBot (Study Agent + V9, KaTeX + clavier maths).
- Écriture maths naturelle en entrée : clavier MausBot (V9).
- Contenu Terminale D (Côte d'Ivoire) : `programme.ts` (Study Agent, code de Sam).
- Français : prompts traduits en FR dans `dt-prompts.ts` / `dt-teaching.ts`.
- Quiz / révision : couverts par la boucle (quiz.py, flash_cards.py,
  question_card.py, review_strategy.py, scheduler.py).
