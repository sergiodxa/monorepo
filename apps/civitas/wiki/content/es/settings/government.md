Quién decide, qué tan rápido, y qué te reprochan los vecinos. Estas reglas se eligen al fundar la ciudad y valen para toda la partida.

{{table settings.government}}

## Quién decide

**{{name settings.mode}}**: por quién podés actuar. Mirá [[Los gobiernos]].

- _{{name options.mode.municipal}}_: manejás la ciudad, y la provincia y la Nación deciden por su cuenta.
- _{{name options.mode.sandbox}}_: podés actuar por todos.

**{{name settings.taxAssignment}}**: qué impuestos le llegan a la ciudad.

- _{{name options.taxAssignment.shared}}_: la ciudad se queda con ingresos brutos y el ABL, y recibe su parte de ganancias por [[La coparticipación|la coparticipación]].
- _{{name options.taxAssignment.local}}_: la ciudad cobra también ganancias, y no se reparte nada.

**{{name settings.legislature}}**: cuándo empieza a regir una tasa nueva, una ley o un préstamo.

- _{{name options.legislature.bills}}_: espera la sesión semanal de [[La Legislatura|la Legislatura]].
- _{{name options.legislature.decree}}_: se aplica apenas lo pedís.

**{{name settings.opposition}}**: si los otros partidos mandan sus propios proyectos de impuestos. Hace falta que haya votación, así que no cambia nada si las leyes rigen de inmediato.

- _{{name options.opposition.proposes}}_: los mandan.
- _{{name options.opposition.silent}}_: solo votan los tuyos.

## Qué cobra la ciudad

**{{name settings.propertyTax}}**: un impuesto sobre lo que se pagaría de alquiler por cada vivienda.

- _{{name options.propertyTax.levied}}_: ponés una tasa para cada franja social. No cobra nada con menos de {{taxes.PROPERTY_TAX_START}} habitantes y llega a la tasa completa con {{taxes.PROPERTY_TAX_FULL}}.
- _{{name options.propertyTax.none}}_: no existe ese impuesto.

## Qué juzgan los vecinos

**{{name settings.streetsOpinion}}**: mirá [[Imagen pública]].

- _{{name options.streetsOpinion.judged}}_: los baches por los que pasa la gente le pesan al dueño de la calle.
- _{{name options.streetsOpinion.ignored}}_: las calles rotas no te cuestan imagen.

**{{name settings.commuteOpinion}}**: ninguno de los tres modos la usa.

- _{{name options.commuteOpinion.judged}}_: cuenta lo que tarda la gente en llegar al trabajo, y los minutos perdidos en el tránsito cuentan doble.
- _{{name options.commuteOpinion.ignored}}_: no cuenta para nada.

**{{name settings.wasteTolerance}}**: quién se va cuando se junta la basura.

- _{{name options.wasteTolerance.by-class}}_: primero los acomodados, mientras las familias más pobres siguen llegando por trabajo. Necesita _{{name options.arrivals.open-posts}}_, en [[Reglas: economía]].
- _{{name options.wasteTolerance.everyone}}_: todas las familias por igual.

**{{name settings.streetLitter}}**: mirá [[Basura en la calle]].

- _{{name options.streetLitter.simulated}}_: la gente tira basura donde camina, y vos pagás barrido, cestos y campañas.
- _{{name options.streetLitter.off}}_: las calles no necesitan nada de eso.
