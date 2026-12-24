---
title: Impuestos
aliases: [Ingresos brutos, Ganancias, ABL]
---

La ciudad vive sobre todo de dos impuestos: ingresos brutos, sobre lo que facturan las empresas, y ABL, sobre las viviendas. Un tercero, Ganancias, sale de los sueldos y es de la nación.

En {{name presets.realistic.name}}, cambiar una tasa es un proyecto y necesita [[Cómo se aprueba una ley|una votación]]. Ningún impuesto puede pasar del {{percent taxes.MAX_TAX_RATE}}.

## Ingresos brutos

Empieza en el {{percent government.taxes.cityBusiness}} de lo que las empresas de la ciudad venden adentro, venden afuera y cobran de alquiler. Rinde desde el primer comercio, así que de esto vive un pueblo chico. Crece con el empleo y con lo que gastan las familias.

Las empresas lo pagan con la misma plata con la que construyen. Si lo subís, el tesoro gana ahora y más adelante se levantan menos casas y comercios.

## ABL

Lo paga cada familia, todos los meses, sobre lo que saldría alquilar su casa, sea inquilina o dueña. La tasa depende de su [[Clases sociales|clase]]:

{{table government.bands}}

Una ciudad con menos de {{taxes.PROPERTY_TAX_START}} habitantes no cobra nada. Desde ahí sube de a poco, y con {{taxes.PROPERTY_TAX_FULL}} habitantes se cobra completo. Contá con él para la segunda etapa de la ciudad.

Podés mover las cinco tasas juntas o una por una. En una ciudad trabajadora casi todas las familias están en las franjas bajas, así que juntan más y le duelen a más gente. Las altas rinden poco hasta que hay vecinos ricos.

## Ganancias

La nación se lleva el {{percent government.taxes.nationIncome}} de los sueldos y [[La coparticipación|devuelve una parte]]. Las jubilaciones no lo pagan. No podés cambiar la tasa.

Si la ciudad cobra todos los impuestos, como en {{name presets.relaxed.name}} y {{name presets.sandbox.name}}, es tuyo: empieza en el {{percent government.taxes.cityIncome}} y la nación no reparte nada.

## Subir o bajar

Cuando subís un impuesto que pagan las familias pasan tres cosas:

1. El tesoro recibe más desde el mes siguiente.
2. A las familias les queda menos. Gastan menos en los comercios, con lo que ingresos brutos junta menos, y baja la [[Imagen pública|aprobación]].
3. En los meses que siguen llega menos gente y se va más.

Subí de a poco y mirá la población entre un aumento y otro. Si la ciudad deja de crecer, te pasaste. Si necesitás plata una sola vez, para una obra, [[Deuda|un préstamo]] suele hacer menos daño que un impuesto que se queda.
