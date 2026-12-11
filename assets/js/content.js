/* content.js — textos fijos del sitio (fuente: «Info para web az_rulpa.docx» y
   «Abreviaturas_y_otros_MISION_ETNO.docx»). Editar aquí para cambiar redacción. */
(function (AZ) {
  "use strict";
  const T = AZ.content = {};

  T.titulo = "Az rulpazugun";
  T.subtitulo = "Mapa de la traducción en mapuzugun";

  T.proyecto = [
    "La traducción ha desempeñado un papel fundamental en la historia escrita del mapuzugun. Desde las primeras traducciones de textos religiosos publicadas en 1606 hasta la diversidad de obras producidas en la actualidad, esta práctica ha permitido la circulación de conocimientos, creencias, relatos y expresiones culturales entre el mapuzugun y otras lenguas. A lo largo de más de cuatro siglos, sus características, funciones y protagonistas han cambiado de acuerdo con las transformaciones sociopolíticas y culturales experimentadas por la sociedad mapuche.",
    "<em>Az rulpazugun. Mapa de la traducción en mapuzugun</em> es un proyecto de investigación que busca documentar, caracterizar y visibilizar esta extensa tradición traductora. Para ello, se propone reunir y poner a disposición del público información sistematizada sobre los textos traducidos desde y hacia el mapuzugun, así como sobre las personas e instituciones que han participado en su producción y circulación. El proyecto cuenta con financiamiento del Fondo Nacional de Fomento del Libro y la Lectura, convocatoria 2025, Línea de Investigación, del Ministerio de las Culturas, las Artes y el Patrimonio del Gobierno de Chile.",
    "Con este propósito, se han construido bases de datos bibliográficas que permiten estudiar la traducción en mapuzugun desde una perspectiva histórica, lingüística, traductológica y editorial.",
    "La información recopilada se organiza en tres periodos históricos, establecidos a partir de las características y funciones predominantes de la producción escrita en mapuzugun (Villena, 2017): el misional (1606–1894), el etnográfico (1895–1980) y el institucional (1981–actualidad). Esta organización permite reconocer las particularidades de cada etapa, así como identificar continuidades y transformaciones en las prácticas de traducción."
  ];

  T.dimensionesIntro = "Las bases de datos contienen información sobre tres dimensiones fundamentales:";
  T.dimensiones = [
    ["Los textos y sus características", "Se registran los títulos, años de publicación, entidades editoras o mandantes, lenguas de origen y de destino, orden y formato de presentación de las lenguas, sistemas de escritura empleados para el mapuzugun, ámbitos temáticos y géneros discursivos. También se incorporan referencias bibliográficas, información sobre reediciones y observaciones que permiten contextualizar las obras."],
    ["Las personas que participan en la producción de los textos", "Se identifican los autores y autoras de las obras, sus colaboradores y, cuando corresponde, los autores de los textos incorporados en compilaciones y otras publicaciones. Se recopila además información sobre su nacionalidad, pertenencia a pueblos indígenas y género, en la medida en que las fuentes permiten establecerla."],
    ["Los traductores y otros agentes de mediación traductora", "Además de identificar a los responsables de las traducciones, el proyecto busca reconocer la participación de otras personas que han contribuido a su elaboración mediante actividades de interpretación, consulta lingüística, revisión, corrección y otras formas de mediación. Para ello, se distingue entre participaciones declaradas en las propias obras, documentadas en fuentes externas, inferidas a partir de indicios concretos y presumibles según el contexto de producción."]
  ];
  T.dimensionesCierre = "Esta última dimensión permite prestar especial atención a la participación de hablantes mapuche, cuyo trabajo no siempre recibió un reconocimiento explícito en las publicaciones históricas.";

  T.paraQue = [
    "<em>Az rulpazugun</em> busca facilitar el acceso a información sobre el patrimonio escrito y traductor en mapuzugun y ofrecer nuevas posibilidades para su estudio.",
    "Los datos recopilados permiten explorar preguntas como: ¿qué textos se han traducido desde y hacia el mapuzugun?, ¿qué lenguas han intervenido en estos intercambios?, ¿qué géneros discursivos y ámbitos de conocimiento han concentrado la actividad traductora?, ¿quiénes han participado en las traducciones?, ¿cómo han cambiado las formas de presentar y escribir el mapuzugun a lo largo del tiempo?",
    "Mediante su plataforma digital, el proyecto busca poner esta información a disposición de investigadores, traductores, docentes, estudiantes, editoriales, hablantes de mapuzugun y todas las personas interesadas en la lengua y la cultura mapuche.",
    "De esta manera, <em>Az rulpazugun</em> contribuye a recuperar, organizar y difundir la memoria de la traducción en mapuzugun, visibilizar a sus protagonistas y generar conocimientos útiles para la investigación, la producción editorial y los procesos de desarrollo y normalización de la lengua."
  ];

  T.equipo = [
    { nombre: "Belén Villena Araya", rol: "Responsable del proyecto", foto: "assets/img/equipo/belen-villena.jpg",
      bio: "Doctora en Comunicación Lingüística y Mediación Multilingüe por la Universitat Pompeu Fabra y profesora asociada de la Universidad de Playa Ancha. Especialista en lingüística aplicada, traducción, terminología, neología y lexicografía de lenguas minorizadas, particularmente del mapuzugun. Cuenta con una amplia trayectoria en investigación, docencia universitaria y proyectos nacionales e internacionales sobre traducción, planificación lingüística y revitalización de lenguas originarias." },
    { nombre: "Alina Namuncura Rodenkirchen", rol: "Recopiladora y analista de metadatos", foto: "assets/img/equipo/alina-namuncura.jpg",
      bio: "Alina Namuncura Rodenkirchen, originaria de Panguipulli, es magíster en Ciencias Regionales de América Latina por la Universidad de Colonia, Alemania, y profesora de idiomas. Cuenta con experiencia en investigación histórica, docencia y educación intercultural. Actualmente es educadora tradicional y docente universitaria, participa en iniciativas de revitalización del mapunzugun y colabora en procesos de búsqueda y reunificación de familias mapuche." },
    { nombre: "Cristian Oyarzo", rol: "Recopilador y analista de metadatos", foto: "assets/img/equipo/cristian-oyarzo.jpg",
      bio: "Cristian Oyarzo (1974) es lingüista y escritor oriundo de Purranque. En 2022 publica la novela Purranque (Emecé Cruz del Sur - Grupo Planeta). En 2023 trabajó como editor del libro de epew Fillke mongen ñi dungun (Azkasis, 2023), de Héctor Mariano. En 2025 obtiene Beca de Creación Literaria del Fondo del Libro para la escritura de un libro de cuentos de pronta publicación." },
    { nombre: "Javier Aguirre Ortiz", rol: "Recopilador y analista de metadatos", foto: "assets/img/equipo/javier-aguirre.jpg",
      bio: "Javier Aguirre Ortiz (Bilbao, País Vasco, 1973). Licenciado en Filología Hispánica por la Universidad de Deusto (1997) y en Filología Inglesa por la UNED (2006). Ha ejercido como profesor de idiomas en España, Francia y Chile, donde reside desde 2009. Es doctor en Estudios Interculturales (Universidad Católica de Temuco, 2022) con una tesis sobre el rol del mapuzugun en poesía mapuche, tema que sigue investigando." },
    { nombre: "Elisa Loncon Antileo", rol: "Traductora al mapuzugun", foto: "assets/img/equipo/elisa-loncon.jpg",
      credito: "Gentileza de Paz Errázuriz", bio: "Académica y consejera universitaria de la Universidad de Santiago de Chile. Doctora en Humanidades y Literatura, magíster en Lingüística. Asesora internacional de Western Sydney University y del centro de investigación Māori Ngā Pae o te Māramatanga. Expresidenta de la Convención Constitucional chilena. Investiga educación, interculturalidad, lenguas y ontologías indígenas. Autora de Azmapu: A Mapuche Philosophy of Care (UBC Press, 2026)." },
    { nombre: "Carlos Aspillaga Valdés", rol: "Soporte tecnológico", foto: "assets/img/equipo/carlos-aspillaga.jpg",
      bio: "Investigador del Centro Nacional de Inteligencia Artificial (CENIA) y PhD(c) en temas de inteligencia artificial, especializado en procesamiento de lenguaje natural y grandes modelos de lenguaje. Es profesor en la Pontificia Universidad Católica de Chile y en CENIA, donde dirige diplomados cursados por miles de estudiantes. Dirige VOCES, iniciativa sin fines de lucro que cocrea herramientas tecnológicas con comunidades indígenas, en sus propias lenguas." }
  ];

  // Agradecimientos (logo + texto), en el orden del documento
  T.agradecimientos = [
    { logo: "assets/img/logos/mincap.png", alt: "Ministerio de las Culturas, las Artes y el Patrimonio — Gobierno de Chile",
      lineas: ["Fondo Nacional de Fomento del Libro y la Lectura", "Ministerio de las Culturas, las Artes y el Patrimonio · Gobierno de Chile"] },
    { logo: "assets/img/logos/anid.png", alt: "Agencia Nacional de Investigación y Desarrollo (ANID)",
      lineas: ["Subvención a la Instalación en la Academia 85250051, convocatoria 2025", "FONDECYT de Iniciación en Investigación 11250692, convocatoria 2025", "Agencia Nacional de Investigación y Desarrollo"] },
    { logo: "assets/img/logos/upla.png", alt: "Universidad de Playa Ancha",
      lineas: ["Facultad de Humanidades", "Universidad de Playa Ancha de Ciencias de la Educación"] },
    { logo: "assets/img/logos/ufro.jpg", alt: "Universidad de La Frontera",
      lineas: ["Centro de Documentación Indígena", "Universidad de La Frontera"] }
  ];

  // Periodos (Villena, 2017)
  T.periodosIntro = [
    "La organización del corpus en tres bases de datos independientes responde a la periodización de la producción escrita en mapuzugun propuesta por Villena (2017), que distingue los periodos misional (1606-1894), etnográfico (1895-1980) e institucional (1981-actualidad). Esta delimitación se fundamenta en las transformaciones sociopolíticas y sociolingüísticas de la sociedad mapuche y, especialmente, en los cambios experimentados por las funciones, los géneros discursivos y los agentes involucrados en la producción escrita en esta lengua. Estos tres periodos, sin embargo, no constituyen etapas excluyentes en términos de prácticas discursivas, sino que se definen por las tendencias predominantes de la producción escrita.",
    "La separación del corpus permite caracterizar las particularidades de cada periodo y, al mismo tiempo, realizar análisis comparativos y diacrónicos sobre los textos, las prácticas de traducción y la participación de los distintos agentes en su producción y circulación."
  ];
  T.periodos = {
    "Misional": { anios: "1606–1894",
      corto: "Producción vinculada a la evangelización: gramáticas, vocabularios y traducciones de textos religiosos cristianos elaboradas por misioneros.",
      texto: "Este periodo se caracteriza por una producción escrita en mapuzugun vinculada principalmente a la evangelización de la población mapuche. Las obras, elaboradas por misioneros, comprenden gramáticas, vocabularios y traducciones de textos religiosos cristianos, destinadas tanto a la formación lingüística de los religiosos como a la difusión de la doctrina cristiana. Predominan los géneros discursivos ajenos a la tradición mapuche, traducidos principalmente del español o del latín. Su delimitación se inicia con la publicación de la gramática de Luis de Valdivia en 1606." },
    "Etnográfico": { anios: "1895–1980",
      corto: "Lingüistas, misioneros y antropólogos documentan la lengua y la cultura: recopilaciones de nütxam, epew y ül traducidos al español.",
      texto: "Este periodo surge en el contexto posterior a la incorporación forzada del territorio mapuche al Estado chileno y se caracteriza por el interés de lingüistas, misioneros, antropólogos y otros investigadores por conocer, describir y documentar la lengua y la cultura mapuche. La producción escrita se concentra principalmente en recopilaciones de géneros discursivos tradicionales, como nütxam, epew y ül, originalmente producidos en mapuzugun y traducidos al español. No obstante, continúan publicándose traducciones de textos religiosos y obras de descripción lingüística. El periodo se inicia con los Estudios araucanos de Rodolfo Lenz (1895–1897)." },
    "Institucional": { anios: "1981–actualidad",
      corto: "La escritura en mapuzugun se diversifica: educación, administración pública, derecho, prensa y literatura, con mayor visibilidad de autores y traductores mapuche.",
      texto: "Este periodo se caracteriza por la diversificación de la producción escrita en mapuzugun y su incorporación a nuevos ámbitos de uso, particularmente la educación, la administración pública, el derecho, la prensa y la literatura. Se observa una proliferación de géneros discursivos no tradicionales, frecuentemente traducidos del español, junto con iniciativas de codificación y normativización de la lengua. Asimismo, adquiere mayor visibilidad la participación de autores y traductores mapuche. Su inicio se sitúa en 1981, con la publicación de ¡Papeltuaiñ mapudungu meo! Lecturas mapuches, que incorpora una propuesta de escritura del mapuzugun." }
  };
  T.refVillena = "Villena, B. (2017). Fuentes para el estudio del mapudungún: Propuesta de periodización. Lenguas y Literaturas Indoamericanas, 19(1), 141-167.";

  // Códigos que aparecen en la planilla institucional y no figuran en el documento de
  // abreviaturas (redacción propuesta: VALIDAR con el equipo).
  T.formatosExtra = [
    ["IND_JUNT", "Independientes juntas", "Versiones independientes de cada lengua publicadas en un mismo volumen."],
    ["Pg_CONS", "Páginas consecutivas", "Presentación de las lenguas en páginas sucesivas."]
  ];
  T.alfabetos = [
    ["Propio", "Sistema de escritura propio de cada autor o autora, anterior a los alfabetos normalizados. Es el que usan todos los textos de los periodos misional y etnográfico."],
    ["Alfabeto Mapuche Unificado (AMU)", "Propuesta de la Sociedad Chilena de Lingüística (1986)."],
    ["Ragileo (RAG)", "Grafemario propuesto por Anselmo Raguileo (1982)."],
    ["Azümchefe (AZÜM)", "Grafemario promovido por la CONADI (2003)."],
    ["ILV", "Escritura empleada en las publicaciones del Instituto Lingüístico de Verano en la década de 1980."],
    ["Fonológico / fonético", "Transcripciones con notación lingüística."],
    ["Otro", "Otros sistemas o combinaciones no normalizadas."]
  ];

  T.observacionesExtra = "No se consideran las traducciones del mapuzugun mediadas por el español.";

})(window.AZ);
