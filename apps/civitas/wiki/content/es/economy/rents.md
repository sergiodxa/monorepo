---
title: Alquileres
---

El alquiler de una vivienda depende de su tamaño, de dónde está y de cuántas viviendas hay vacías en la ciudad.

## El tamaño y el lugar

Donde el suelo no agrega nada, el metro cuadrado pide {{money world.DEFAULT_CONFIG.prices.rentPerSquareMeter}} por mes. Así, una [[Casa]] se alquila a {{money society.rents.house}}, un departamento en cualquier [[Edificio de departamentos]] o torre a {{money society.rents.apartments}} y uno arriba de un comercio a {{money society.rents.mixedUse}}.

Los empleos que quedan a mano lo suben, y también las plazas, las escuelas y el agua limpia cerca. El ruido, el humo y la mugre lo bajan. En [[Valor del suelo]] está todo lo que cuenta.

## Cuántas hay vacías

Los alquileres se quedan quietos mientras alrededor del {{percent social-classes.HEALTHY_VACANCY}} de las viviendas esté vacío.

- **Con menos**, suben: hasta un {{percent social-classes.HOUSING_PRESSURE.full.scarcity}} más cuando no queda ninguna.
- **Con más**, bajan: hasta un {{percent social-classes.HOUSING_PRESSURE.full.slack}} menos cuando está vacío el {{percent social-classes.SLACK_VACANCY}}.

Se mueven despacio, como mucho un {{percent social-classes.SCARCITY_RISE_PER_MONTH}} por mes para arriba y un {{percent social-classes.SCARCITY_FALL_PER_MONTH}} para volver. Además dejan de subir por encima de lo normal después de un mes en el que tus hogares gastaron más de lo que ganaron.

La ventana Ciudad dice cómo están y por qué, en Alquileres.

En una partida tranquila suben un {{percent social-classes.HOUSING_PRESSURE.soft.scarcity}} y bajan un {{percent social-classes.HOUSING_PRESSURE.soft.slack}} como mucho. En una libre nada de esto los mueve.

## Quién los cobra

El alquiler es para las empresas que construyeron las viviendas, y paga las próximas. No es plata del municipio, salvo por los [[Impuestos|impuestos]]. Los alquileres altos hacen que los desarrolladores construyan, y también echan a las familias que [[Vivienda|no los pueden pagar]].

Para bajarlos, zonificá suelo para viviendas hasta que algunas queden vacías.
