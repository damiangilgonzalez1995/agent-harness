import json

import pytest

import plan

CORTES = [{"ini": 4, "fin": 5}]


def escribir(tmp_path, tramos, cortes=()):
    p = tmp_path / "plan.json"
    p.write_text(json.dumps({"clip": "cortado.mp4", "cortes_extra": list(cortes), "tramos": tramos,
                             "aprobado": False}), encoding="utf-8")
    return p


def test_remapear_antes_de_un_corte():
    assert plan.remapear(3, CORTES) == 3


def test_remapear_despues_de_un_corte():
    assert plan.remapear(6, CORTES) == 5


def test_remapear_dentro_de_un_corte():
    assert plan.remapear(4.5, CORTES) is None


def test_tramo_que_cruza_un_corte_se_recorta():
    assert plan.remapear_tramo(3, 6, CORTES) == (3, 5)


def test_tramo_entero_dentro_de_un_corte_se_descarta():
    assert plan.remapear_tramo(4.2, 4.8, CORTES) is None


def test_cortes_desordenados_y_solapados():
    cortes = [{"ini": 8, "fin": 9}, {"ini": 4, "fin": 5}, {"ini": 4.5, "fin": 6}]
    assert plan.remapear(10, cortes) == 7
    assert plan.tramos_que_quedan(cortes, 12) == [(0, 4), (6, 8), (9, 12)]


def test_plan_rechaza_fx_desconocido(tmp_path):
    p = escribir(tmp_path, [{"ini": 0, "fin": 2, "texto": "hola", "efecto": {"fx": "explosion"}}])
    with pytest.raises(ValueError, match="explosion"):
        plan.leer_plan(p)


def test_plan_rechaza_tramo_invertido(tmp_path):
    p = escribir(tmp_path, [{"ini": 3, "fin": 3, "texto": "hola"}])
    with pytest.raises(ValueError):
        plan.leer_plan(p)


def test_plan_valido_sin_efectos(tmp_path):
    p = escribir(tmp_path, [{"ini": 0, "fin": 2, "texto": "hola"}], [{"ini": 0.5, "fin": 0.8, "motivo": "eh"}])
    datos = plan.leer_plan(p)
    assert datos["tramos"][0]["texto"] == "hola"
