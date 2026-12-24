---
title: Valor del suelo
---

Hay lugares que valen más que otros: los que tienen muchos trabajos a mano, una plaza cerca y poco ruido. Ahí los alquileres son más altos, los desarrolladores pagan más por la concesión y se pueden construir torres.

La vista **{{name toolbar.landValue}}** pinta la ciudad según ese valor, para viviendas, comercios o industria. Hacé clic en un lugar para ver qué lo sube y qué lo baja.

## Primero, el trabajo

La base es a cuántos puestos se llega desde ahí en hora pico. Una calle nueva la sube en todo un sector, y [[Tránsito|los embotellamientos]] la bajan. Un lugar desde el que no se llega a ningún trabajo no tiene precio.

## Lo que hay cerca

{{table city.land-value}}

Cada número es lo máximo que puede hacer esa cosa. Pierde fuerza con la distancia, y una segunda plaza al lado de la primera suma menos que la primera. Todo junto puede, como mucho, duplicar el valor de un lugar o quitarle el {{percent land-value.MAX_LOWER}}.

El suelo de uso mixto cuenta mitad como vivienda y mitad como comercio.

## Cómo subirlo

- Poné las plazas, las escuelas y los centros de salud entre las casas, no en el borde.
- Dejá la industria y la basura a unas cuadras, del lado hacia donde sopla el viento.
- [[Recolección de residuos|Juntá la basura]] y mantené [[Desgaste y averías|las calles]] en buen estado. Las dos cosas bajan el valor enseguida.
- No construyas donde se inunda: una [[Inundaciones y otros riesgos|inundación]] se recuerda durante {{flood.FLOOD_HISTORY_YEARS}} años.
- Limpiá [[El río|el río]]. Sucio, les saca a las orillas lo que ganarían por estar ahí.
