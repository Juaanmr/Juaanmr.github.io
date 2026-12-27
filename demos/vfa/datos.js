/* Datos de ejemplo de la demo de Visión de Fe.
   Las fechas se cuentan desde hoy: en los eventos, [días, día de la semana]; en los mensajes, [días, hora]. */
const VFA = {
  ministerios: [
    {"id":1,"nombre":"Jóvenes","descripcion":"Un espacio para que los jóvenes crezcan en su fe, formen amistades sanas y descubran el propósito de Dios para sus vidas.","imagen":"","responsable":"Equipo de Jóvenes","horario":"Viernes 19:30h","activo":1},
    {"id":2,"nombre":"Niños","descripcion":"Enseñamos a los más pequeños sobre el amor de Dios de una forma divertida, segura y adaptada a su edad.","imagen":"","responsable":"Equipo de Niños","horario":"Domingos 11:00h","activo":1},
    {"id":3,"nombre":"Alabanza","descripcion":"Servimos a la iglesia guiando la adoración con música y cánticos que glorifican a Dios.","imagen":"","responsable":"Equipo de Alabanza","horario":"Ensayos: Jueves 19:00h","activo":1},
    {"id":4,"nombre":"Mujeres","descripcion":"Un ministerio donde las mujeres se animan, oran juntas y crecen en su caminar con Dios y en familia.","imagen":"","responsable":"Equipo de Mujeres","horario":"Un sábado al mes","activo":1},
    {"id":5,"nombre":"Hombres","descripcion":"Espacio de comunión, oración y crecimiento para los hombres de la iglesia, animándoles a ser hombres de fe.","imagen":"","responsable":"Equipo de Hombres","horario":"Un sábado al mes","activo":1},
    {"id":6,"nombre":"Evangelismo","descripcion":"Llevamos el mensaje de esperanza del Evangelio a nuestra ciudad de Albacete con amor y servicio.","imagen":"","responsable":"Equipo de Evangelismo","horario":"Salidas mensuales","activo":1},
    {"id":7,"nombre":"Oración","descripcion":"Sostenemos en oración a la iglesia, a las familias y a la ciudad. Creemos en el poder de la oración.","imagen":"","responsable":"Equipo de Oración","horario":"Martes 19:30h","activo":1},
    {"id":8,"nombre":"Enseñanza Bíblica","descripcion":"Estudiamos juntos la Palabra de Dios para crecer en conocimiento, fe y madurez espiritual.","imagen":"","responsable":"Equipo de Enseñanza","horario":"Miércoles 19:30h","activo":1},
    {"id":9,"nombre":"Servicio y Ayuda Social","descripcion":"Mostramos el amor de Cristo de forma práctica ayudando a las personas y familias que más lo necesitan.","imagen":"","responsable":"Equipo de Acción Social","horario":"Según necesidad","activo":1}
  ],
  eventos: [
    {"id":1,"titulo":"Culto Especial de Adoración","descripcion":"Una noche dedicada a la adoración y la presencia de Dios. ¡Invita a tus amigos y familia!","imagen":"","fecha":[14,0],"hora":"19:00","lugar":"Visión de Fe Albacete","estado":"confirmado","activo":1},
    {"id":2,"titulo":"Encuentro de Jóvenes","descripcion":"Un fin de semana lleno de actividades, talleres y enseñanza para los jóvenes de la iglesia.","imagen":"","fecha":[35,6],"hora":"17:00","lugar":"Visión de Fe Albacete","estado":"proximamente","activo":1},
    {"id":3,"titulo":"Jornada de Evangelismo","descripcion":"Salimos juntos a compartir el amor de Dios con nuestra ciudad. ¡Te esperamos!","imagen":"","fecha":[21,6],"hora":"10:30","lugar":"Centro de Albacete","estado":"proximamente","activo":1},
    {"id":4,"titulo":"Cena de Comunión Familiar","descripcion":"Una tarde para compartir mesa, testimonios y comunión como familia de la fe.","imagen":"","fecha":[-30,6],"hora":"20:00","lugar":"Visión de Fe Albacete","estado":"finalizado","activo":1}
  ],
  mensajes: [
    {"id":1,"nombre":"Raquel Soto","telefono":"600 123 456","email":"raquel@ejemplo.com","asunto":"Quiero participar en: Alabanza","mensaje":"Hola, toco la guitarra desde hace años.\n¿Qué días ensayáis?","estado":"nuevo","fecha_mensaje":[-1,"18:20"]},
    {"id":2,"nombre":"Marcos Peña","telefono":"","email":"marcos@ejemplo.com","asunto":"Horario del domingo","mensaje":"¿Hay actividades para niños durante el culto?","estado":"leido","fecha_mensaje":[-4,"10:05"]},
    {"id":3,"nombre":"Noelia Cano","telefono":"600 654 321","email":"noelia@ejemplo.com","asunto":"","mensaje":"Gracias por la acogida del domingo pasado.","estado":"respondido","fecha_mensaje":[-9,"21:40"]}
  ],
  solicitudes: [
    {"id":1,"nombre":"Iván Mora","telefono":"600 222 333","email":"ivan@ejemplo.com","evento_interes":"Encuentro de Jóvenes","mensaje":"Somos un grupo de cinco.\n¿Hace falta apuntarse antes?","estado":"nueva","fecha_solicitud":[-2,"16:15"]},
    {"id":2,"nombre":"Lucía Ferrer","telefono":"600 444 555","email":"","evento_interes":"Cena de Comunión Familiar","mensaje":"","estado":"atendida","fecha_solicitud":[-33,"12:30"]}
  ]
};
