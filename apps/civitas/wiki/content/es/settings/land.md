Cómo consiguen tierra los desarrolladores, cuánto pagan por ella y hasta dónde puede extenderse la ciudad.

{{table settings.land}}

## Concesiones

[[Arrendar el suelo]] explica cómo funciona una concesión. Estas reglas la cambian.

**{{name settings.landTenure}}**

- _{{name options.landTenure.leasehold}}_: los desarrolladores tienen la tierra por unos años.
- _{{name options.landTenure.freehold}}_: la pagan igual, pero nada vence, así que dejan de importar los plazos y las renovaciones.

**{{name settings.leaseYearsResidential}}**, **{{name settings.leaseYearsCommercial}}** y **{{name settings.leaseYearsIndustrial}}** dicen cuánto dura cada una. Los edificios de uso mixto usan el plazo residencial. Si se paga por mes, un plazo más corto son cuotas más altas.

**{{name settings.leaseRenewal}}**

- _{{name options.leaseRenewal.unless-planned}}_: se renueva mientras la zona siga siendo la misma. Para recuperar un terreno, cambiale la zona.
- _{{name options.leaseRenewal.always-revert}}_: la tierra y sus edificios pasan siempre a la ciudad.

**{{name settings.renewalPrice}}**

- _{{name options.renewalPrice.premium}}_: se paga otra vez la misma prima.
- _{{name options.renewalPrice.free}}_: no se paga nada.

## Cuánto gana la ciudad

**{{name settings.reservePrice}}** es la parte del valor de la tierra que los desarrolladores pagan como prima. Una parte alta le deja más a la ciudad; una baja les deja a ellos más plata para construir.

**{{name settings.premiumPayment}}**

- _{{name options.premiumPayment.monthly}}_: la prima se reparte en todo el plazo, con intereses.
- _{{name options.premiumPayment.upfront}}_: hay que juntar la plata de la tierra y la del edificio a la vez, así que las obras arrancan más despacio.

**{{name settings.landIncome}}**

- _{{name options.landIncome.building}}_: las primas van a un fondo que solo paga obras y tierra, y que se gasta antes que el tesoro.
- _{{name options.landIncome.spendable}}_: van al tesoro y también pagan sueldos.

**{{name settings.groundRent}}**

- _{{name options.groundRent.share-of-premium}}_: además se paga {{percent leases.GROUND_RENT_SHARE}} de la prima todos los meses.
- _{{name options.groundRent.none}}_: solo se paga la prima.

## Precios y alquileres

**{{name settings.landValuation}}**

- _{{name options.landValuation.rent-paid}}_: la tierra pasa a valer según lo que la gente paga de verdad de alquiler. El cambio empieza con {{rules.valuationStart}} habitantes y se completa con {{rules.valuationFull}}.
- _{{name options.landValuation.list-rent}}_: mantiene para siempre un valor más alto, como si todas las casas pagaran el alquiler completo.

**{{name settings.housingPressure}}** dice qué parte de su ingreso puede gastar una familia en alquiler antes de buscar algo más barato, o de irse de la ciudad si no lo encuentra. Con _{{name options.housingPressure.off}}_ tampoco suben los alquileres cuando faltan viviendas. Mirá [[Alquileres]].

**{{name settings.vacancyRents}}**

- _{{name options.vacancyRents.fall}}_: los alquileres bajan mientras haya muchas viviendas vacías.
- _{{name options.vacancyRents.hold}}_: se quedan donde estaban.

## Límites de la ciudad

**{{name settings.cityLimits}}**: mirá [[Límites de la ciudad]].

- _{{name options.cityLimits.open}}_: todo el mapa es tuyo.
- _{{name options.cityLimits.province}}_: empezás con {{founding.side}} km por lado y le comprás el resto a la provincia.
- _{{name options.cityLimits.neighbours}}_: lo mismo, y además podés comprarles a las ciudades vecinas.

**{{name settings.landPurchase}}** dice si esa tierra sale su precio completo o la mitad.

**{{name settings.mapSize}}**: un mapa más chico anda mejor en una computadora vieja. El más chico es más o menos del tamaño de la tierra con la que empieza una ciudad.

<notice kind="note">

**{{name settings.landPricing}}**, **{{name settings.leaseResale}}** y **{{name settings.leaseTransferDuty}}** todavía no cambian nada en el juego, elijas lo que elijas.

</notice>
