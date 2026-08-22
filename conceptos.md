# Conceptos financieros de Antbear

Antbear distingue entre **presupuestos, transacciones planificadas y transacciones reales**. Aunque estos conceptos están relacionados, representan situaciones diferentes dentro de la gestión financiera.

La idea principal es separar:

* Lo que **esperamos gastar**.
* Lo que **sabemos que tendremos que pagar**.
* Lo que **efectivamente gastamos**.
* Y, cuando corresponde, **cómo se distribuye un presupuesto entre varias personas**.

---

## 1. Presupuesto

Un **presupuesto** representa una proyección del monto que se espera gastar durante un período determinado en una categoría o subcategoría.

Responde principalmente a la pregunta:

> **¿Cuánto espero gastar en esto durante este período?**

### Ejemplo

**Categoría:** Vida
**Subcategoría:** Salidas a comer
**Presupuesto mensual:** $100.000

El usuario no está diciendo que necesariamente realizará una transacción de $100.000.

El monto puede estar compuesto por múltiples transacciones:

* Restaurante: $25.000
* Delivery: $20.000
* Restaurante: $30.000
* Cafetería: $15.000
* Otros: $10.000

Total:

**$100.000**

El presupuesto permite comparar la proyección con el comportamiento real.

Si finalmente se gastan $125.000:

> Presupuesto: $100.000
> Gasto real: $125.000
> Sobregasto: $25.000

### Características

Un presupuesto:

* No representa una transacción.
* No necesariamente tiene una fecha específica de pago.
* Puede existir aunque todavía no existan transacciones.
* Agrupa múltiples transacciones reales.
* Permite establecer límites o metas de gasto.
* Se evalúa durante un período determinado, normalmente mensual.

**Conceptualmente:**

> **Presupuesto = proyección agregada del gasto esperado.**

---

# 2. Transacción planificada

Una **transacción planificada** representa una obligación o movimiento financiero futuro que el usuario sabe que debería ocurrir.

Responde a la pregunta:

> **¿Qué pago o movimiento sé que tendré que realizar en el futuro?**

A diferencia del presupuesto, una transacción planificada normalmente tiene:

* Monto.
* Fecha o frecuencia.
* Concepto.
* Categoría/subcategoría.
* Cuenta asociada.
* Recurrencia, cuando corresponde.

### Ejemplo

**Netflix**

> $10.000
> Día 15 de cada mes

Esto representa una obligación concreta.

No estamos diciendo:

> "Espero gastar $10.000 en entretenimiento."

Estamos diciendo:

> "Sé que aproximadamente el día 15 tendré que pagar $10.000 por Netflix."

Cuando llega la fecha y el pago se realiza, la planificación puede dar origen a una **transacción real**.

### Características

Una transacción planificada:

* Representa un evento financiero futuro conocido.
* Puede tener una fecha específica.
* Puede ser recurrente.
* Puede convertirse en una transacción real.
* Puede formar parte de un presupuesto.

**Conceptualmente:**

> **Transacción planificada = obligación o movimiento financiero futuro conocido.**

---

# 3. Transacción real

Una **transacción real** representa un movimiento financiero que efectivamente ocurrió.

Responde a la pregunta:

> **¿Qué ocurrió realmente con mi dinero?**

Ejemplo:

> 15 de agosto
> Netflix
> $10.000
> Cuenta corriente

Esta transacción representa el hecho financiero ocurrido.

Las transacciones reales son las que permiten comparar el comportamiento financiero con las proyecciones y obligaciones previamente definidas.

Por ejemplo:

> Presupuesto de suscripciones: $30.000
> Planificaciones: $24.000
> Transacciones reales: $24.000

---

# 4. Relación entre presupuesto, planificación y transacción

Estos tres conceptos deben mantenerse separados, pero pueden relacionarse.

### Ejemplo: Suscripciones

El usuario puede establecer:

**Presupuesto**

> Vida → Suscripciones
> $30.000 mensuales

Dentro de ese presupuesto puede tener:

**Transacciones planificadas**

* Netflix → $10.000
* Disney+ → $8.000
* Prime Video → $6.000

Total planificado:

**$24.000**

Posteriormente pueden generarse las:

**Transacciones reales**

* Netflix → $10.000
* Disney+ → $8.000
* Prime Video → $6.000

Total gastado:

**$24.000**

Antbear podría mostrar:

> Presupuesto: $30.000
> Planificado: $24.000
> Gastado: $24.000
> Disponible: $6.000

Esto permite entender que:

* El presupuesto establece cuánto se espera gastar.
* Las planificaciones indican qué obligaciones futuras se conocen.
* Las transacciones reales indican qué ocurrió efectivamente.

---

# 5. Presupuesto compartido

Un **presupuesto compartido** es un presupuesto que involucra a dos o más personas y representa un objetivo de gasto común.

Es especialmente útil para parejas, familias, compañeros de vivienda o cualquier grupo que comparta determinados gastos.

Responde a dos preguntas:

> **¿Cuánto esperamos gastar en conjunto?**

y

> **¿Cuánto corresponde aportar a cada participante?**

### Ejemplo

Una pareja establece un presupuesto mensual para alimentación del hogar:

**Alimentación**

> Presupuesto total: $300.000

Participantes:

* Persona A → $200.000
* Persona B → $100.000

Los aportes comprometidos suman:

**$300.000**

Sin embargo, cada persona mantiene sus propias finanzas personales.

Compartir este presupuesto **no significa compartir todas las cuentas, ingresos o gastos personales**.

Cada usuario solamente debe acceder a la información relacionada con los presupuestos compartidos de los que forma parte.

---

# 6. Aporte comprometido vs. aporte realizado

Dentro de un presupuesto compartido es importante distinguir entre lo que una persona **se comprometió a aportar** y lo que efectivamente **aportó**.

### Ejemplo

Presupuesto:

> Alimentación → $300.000

Compromisos:

* Persona A → $200.000
* Persona B → $100.000

Durante el mes:

* Persona A aporta $200.000.
* Persona B aporta $50.000.

Antbear debería poder mostrar:

| Participante | Comprometido | Aportado | Pendiente |
| ------------ | -----------: | -------: | --------: |
| Persona A    |     $200.000 | $200.000 |        $0 |
| Persona B    |     $100.000 |  $50.000 |   $50.000 |

Esto permite identificar claramente que el presupuesto común todavía no ha recibido todos los aportes comprometidos.

---

# 7. Presupuesto compartido vs. gasto compartido

Un presupuesto compartido **no necesariamente significa que todos los gastos deban dividirse en partes iguales**.

Por ejemplo:

> Presupuesto de alimentación: $300.000

Puede existir una distribución:

* Persona A → $200.000
* Persona B → $100.000

Pero durante el mes los gastos reales pueden ser:

* Supermercado → $150.000
* Restaurante → $80.000
* Delivery → $45.000
* Otros → $100.000

Total:

**$375.000**

En este caso:

> Presupuesto: $300.000
> Gasto real: $375.000
> Sobregasto: $75.000

El objetivo del presupuesto compartido es permitir visualizar **el panorama financiero común**, independientemente de quién realizó cada transacción.

---

# 8. Principio fundamental de Antbear

Los conceptos deben mantenerse separados:

```text
PRESUPUESTO
    ↓
¿Qué espero gastar?

PLANIFICACIÓN
    ↓
¿Qué sé que tendré que pagar?

TRANSACCIÓN REAL
    ↓
¿Qué ocurrió realmente?

PRESUPUESTO COMPARTIDO
    ↓
¿Qué esperamos gastar en conjunto
y cómo se distribuye el aporte entre las personas?
```

Estos conceptos pueden relacionarse entre sí, pero **no deben confundirse**.

Un presupuesto puede existir sin planificaciones.

Una planificación puede existir sin un presupuesto.

Una transacción real puede existir sin haber sido planificada.

Y un presupuesto compartido puede contener múltiples planificaciones y transacciones realizadas por diferentes participantes.

---

# 9. Ejemplo completo

Supongamos que una pareja define:

### Alimentación del hogar

**Presupuesto mensual:**

> $300.000

**Aportes comprometidos:**

> Persona A → $200.000
> Persona B → $100.000

Durante el mes:

**Aportes realizados:**

> Persona A → $200.000
> Persona B → $100.000

**Gastos reales:**

> Supermercado → $180.000
> Delivery → $45.000
> Restaurantes → $70.000
> Otros → $80.000

**Total gastado:**

> $375.000

Antbear puede mostrar:

> **Presupuesto:** $300.000
> **Aportado:** $300.000
> **Gastado:** $375.000
> **Sobregasto:** $75.000

Esto permite llegar a conclusiones que serían difíciles de obtener mirando únicamente las finanzas individuales.

Por ejemplo:

* El presupuesto podría estar subestimado.
* Los gastos del hogar podrían ser demasiado altos.
* Alguna categoría podría estar concentrando demasiado gasto.
* Podría ser conveniente cambiar de proveedor o establecimiento.
* La pareja podría decidir aumentar el presupuesto mensual.

---

# Principio de diseño

Antbear debe tratar estos conceptos como **entidades relacionadas pero independientes**.

El objetivo no es solamente registrar dinero, sino permitir que el usuario pueda entender:

> **Lo que esperaba gastar → lo que tenía comprometido → lo que efectivamente gastó → y, cuando existe un presupuesto compartido, cómo se distribuyó entre las personas.**

Esta separación conceptual debe mantenerse tanto en la base de datos como en el backend y en la interfaz de usuario.
