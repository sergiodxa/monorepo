---
title: Escuelas y grados
aliases: [Escuelas]
---

Un banco cuenta cuando se cumplen tres cosas: hay un docente, la escuela tiene luz y agua, y un alumno puede llegar. Los que se quedan sin banco no van a la escuela, no rinden y no se reciben de nada.

## Docentes

El {{percent places.TEACHING_SHARE}} de los puestos de una escuela es para docentes, y todas las escuelas comparten los que tiene la ciudad. Si falta la mitad, cada escuela tiene la mitad de los bancos.

Por eso una escuela nueva puede no sumar nada al principio: necesita docentes antes de sentar a un alumno más. Los que faltan vienen de otros pueblos, cada mes un {{percent places.recruited}} de los que todavía hacen falta, y cada uno cuesta un {{percent recruitment.REGIONAL_PREMIUM}} de sueldo más. Se van apenas los reemplazan docentes de la ciudad, y para eso está el [[Instituto superior]].

<notice kind="tip">

Si abrís tres escuelas juntas, las tres se quedan esperando a los mismos docentes. Abrí una, y poné la siguiente cuando esté completa.

</notice>

## Distancia

Los alumnos viajan hasta {{places.SCHOOL_TRAVEL_MINUTES}} minutos por calle. Un río sin puente puede dejar fuera de alcance una escuela que en el mapa parece cerca. Con [[Transporte escolar|micros escolares]] llegan a escuelas más alejadas.

El panel de la ciudad cuenta por separado a los alumnos que están fuera de alcance y a los que se quedaron sin lugar. Los primeros necesitan una escuela más cerca de su casa; los segundos, más escuelas, o más docentes en las que ya tenés.

## Grados y exámenes

La escuela empieza a los {{schooling.EDUCATION_STAGES.0.entryAge}} años y tiene tres etapas: la primaria, de {{schooling.EDUCATION_STAGES.0.grades}} grados, y el ciclo básico y el superior de la secundaria, de {{schooling.EDUCATION_STAGES.1.grades}} cada uno. Todos los grados terminan con exámenes.

- Las notas siguen a la enseñanza. Si no faltan docentes el promedio es de {{schooling.SCORE_MEAN}} puntos, y cada docente que falta lo baja.
- Los que no aprueban pueden recuperar en las clases de apoyo; el resto repite, y ocupa un banco un año más.
- Hasta los {{school-roll.COMPULSORY_AGE}} nadie puede dejar. Después, algunos de los que no aprueban el último grado abandonan sin título.

Qué cuenta como aprobar lo decide tu gobierno: mirá [[Pasar de grado]]. También puede pagarles [[Becas]] a los mejores alumnos.

## Orientaciones

En el ciclo superior cada alumno elige una orientación, y casi todas necesitan un aula especial. En cada una entran {{places.PUPILS_PER_ROOM}} alumnos. Los que no encuentran lugar hacen la general.

{{table places.tracks}}

Toda [[Escuela]] tiene un laboratorio y una sala de computación; talleres hay solo en una [[Escuela técnica]]. La que hay que cuidar es biología, porque de ahí salen los enfermeros de la ciudad, y de ningún otro lado.
