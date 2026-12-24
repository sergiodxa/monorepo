---
title: Los gobiernos
aliases: [Gobiernos]
---

Vos sos la ciudad. Arriba tuyo hay una nación, al lado una provincia, y cada una cobra sus impuestos y decide sobre lo suyo.

{{table government.governments}}

Una ley vale para todos los que viven bajo el gobierno que la dictó. Si la nación y la ciudad deciden sobre lo mismo, en la ciudad vale lo que decidió la ciudad.

## Qué hacen los demás

La nación le da a la ciudad sus primeros {{money world.DEFAULT_CONFIG.startingFunds}} y, cada mes, [[La coparticipación|una parte de Ganancias]]. Su tesoro no tiene fondo, así que nunca necesita tocar un impuesto.

La provincia gobierna las localidades que te rodean. Cuida sus cuentas como vos: después de {{governance.DEFICIT_MONTHS}} meses seguidos gastando más de lo que entra, sube su impuesto {{government.points.rateStep}} puntos. Lo baja después de {{governance.SURPLUS_MONTHS}} meses de superávit, cuando tiene ahorrados más de {{governance.RESERVE_MONTHS}} meses de gastos. El panel Leyes muestra esas decisiones. También es la provincia la que te vende tierra y agua, como cuenta [[Convenios con la región]].

## En otras partidas

Si la ciudad [[Impuestos|cobra todos los impuestos]], como en {{name presets.relaxed.name}} y {{name presets.sandbox.name}}, la nación y la provincia no cobran ninguno ni reparten nada. En {{name presets.sandbox.name}} podés actuar como cualquier gobierno, y ninguno decide nada por su cuenta.
