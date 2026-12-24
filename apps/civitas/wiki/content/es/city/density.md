---
title: Densidad
---

La densidad marca cuán altos pueden ser los edificios de una zona. La elegís al pintar la zona, y cambiarla es gratis.

{{table city.densities}}

## Es un tope, no una orden

Un desarrollador prueba primero con el edificio más alto que permite la densidad, y si no se puede se conforma con uno más bajo. Un edificio alto espera:

- demanda para al menos la mitad de lo que entraría en él;
- electricidad y agua para todo el edificio;
- un lote del tamaño justo, con todo el terreno en esa densidad;
- [[Terreno y desniveles|un suelo]] que lo aguante;
- [[Cloacas|cloacas]], cuando hay más de {{sewerage.DENSE_RESIDENTS_PER_HECTARE}} habitantes por hectárea alrededor;
- si es una torre, un lugar donde la gente pague más por vivir, como dice la tabla.

**{{name windows.city}}** muestra, en cada zona, qué está frenando a los edificios más altos.

## Que una calle ya construida crezca en altura

Subí la densidad del terreno. Los desarrolladores reemplazan un edificio solo cuando en la zona no quedan lotes vacíos, cuando en el nuevo entra por lo menos el doble y cuando cabe en el lote del anterior. Por eso los lotes chicos siguen bajos, por más densidad que les pongas.

Bajar la densidad no demuele nada: lo que ya pasa el tope se queda.
