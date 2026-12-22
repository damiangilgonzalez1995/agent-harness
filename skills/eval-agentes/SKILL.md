---
name: eval-agentes
description: "Use only when creating or editing an AI agent, its prompts or a multi-agent graph: dataset and DeepEval metrics per node and end to end first, then the prompts, then an overfitting audit by an independent subagent. NOT measuring or gating an unchanged system (that is `agent-eval`), NOT the agent loop or tools (that is `building-agents`), NOT a standalone prompt (that is `prompt-engineering`), NOT skills or CLAUDE.md (that is `writing-for-agents`)."
tags: [agents, evals, deepeval, prompts, overfitting, ai]
recommends: [agent-eval, building-agents, prompt-engineering]
profiles: [minimal, core, ui, full]
origin: damiangil
---

# Evaluación de agentes

Idea central: Claude puede desarrollar el agente él solo, pero si no se sabe cómo evaluarlo no se sabe si funciona. Por eso **la evaluación va antes que los prompts**. Esto se construye junto al usuario: Claude propone y el usuario valida.

## 1 · Entender el agente

Describe con el usuario qué hace el agente: entradas, salidas, herramientas y, si es un grafo, sus nodos, qué recibe y qué devuelve cada uno y cómo se conectan. Deja ese mapa escrito en el repo.

## 2 · Dataset de preguntas y respuestas correctas

- Para **cada nodo** y para **el grafo completo**, crea casos con una entrada y la salida correcta esperada (o los criterios que debe cumplir, la herramienta que debe llamar, etc.).
- Claude puede generar casos sintéticos, pero **el usuario valida las respuestas correctas**.
- Cubre casos normales, casos límite y casos en los que el agente debe negarse o pedir más datos.
- Separa un conjunto de desarrollo y otro de test reservado, que no se mira mientras se ajustan los prompts.
- Guarda el dataset versionado en el repo (por ejemplo, `evals/datasets/`).

## 3 · Métricas con DeepEval

Usa **DeepEval** como framework de evaluación.

- **Por nodo**: métricas adecuadas a lo que hace el nodo (GEval con criterios propios, corrección de herramientas, fidelidad al contexto, formato de salida, etc.).
- **Grafo completo**: métricas de extremo a extremo sobre la respuesta final y la trayectoria.
- Acuerda con el usuario un umbral de aprobado para cada métrica. Eso define cuándo el desarrollo está bien.
- Deja los tests de evaluación en el repo (por ejemplo, `evals/`) para que se puedan ejecutar con un solo comando.

## 4 · Desarrollo

Con la evaluación lista, Claude desarrolla o edita los prompts y el código del agente por su cuenta.

Por defecto, **nada de one-shot ni few-shot en los prompts** salvo que el usuario lo pida. Provocan overfitting y el modelo acaba copiando los casos de ejemplo.

## 5 · Auditoría anti-overfitting (antes de lanzar las pruebas)

Antes de ejecutar la evaluación, lanza **un subagente independiente** que no haya escrito los prompts. Le pasas los prompts y el dataset y comprueba:

- que no haya ejemplos one-shot o few-shot;
- que no aparezcan casos, entidades, cifras o frases del dataset dentro de los prompts;
- que no haya reglas hechas a medida para pasar casos concretos en vez de reglas generales;
- que no se filtren las respuestas esperadas.

Si encuentra algo, se corrige antes de evaluar. Un resultado bueno con prompts sobreajustados no vale.

## 6 · Ejecutar y repetir

1. Evalúa primero **nodo a nodo** y después **el grafo completo**.
2. Informa de forma breve: métricas por nodo y del grafo, qué casos fallan y por qué.
3. Itera los prompts (repitiendo la auditoría del paso 5 tras cada cambio) hasta superar los umbrales en desarrollo.
4. Al final, pasa una vez el conjunto de test reservado.

## 7 · Que se quede para el resto del desarrollo

El dataset, las métricas y los umbrales se quedan en el repo como evaluación de regresión. Cualquier cambio futuro en prompts, modelo o herramientas vuelve a pasar por aquí.
