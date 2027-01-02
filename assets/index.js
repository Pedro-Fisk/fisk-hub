/* index.html: o JavaScript que morava inline no fim do <body>, na mesma ordem dos blocos <script> de antes;
   extraído em 31/10/2026 (auditoria de 30/10, M6). Cada bloco virou uma seção marcada com "═══ bloco N". As declarações de topo
   (var, let, const, function) continuam globais, como eram entre blocos inline. O ?v= vem do md5 do arquivo (scripts/bump-version.js). */

/* ═══ bloco 1 ═══ */
    /* no idioma do Hub (Pedro, 27/10/2026): o acervo tem professor (pt), professor_en e professor_es, na mesma ordem.
       Sem a lista do idioma (arquivo antigo em cache), fica a de português. Trocar o idioma no menu sorteia de novo. */
    window.hubFrase = function () {
      var el = document.getElementById('heroFrase'); if (!el || !window.FISK_FRASES) return;
      var l = 'pt'; try { l = typeof fiskIdioma === 'function' ? fiskIdioma() : (localStorage.getItem('fisk_lang') || 'pt'); } catch (e) {}
      var chave = l === 'pt' || !FISK_FRASES['professor_' + l] ? 'professor' : 'professor_' + l;
      el.textContent = '✨ ' + FISK_FRASES.sorteia(chave); el.hidden = false;
    };
    window.hubFrase();
    (function () {
      var el = document.getElementById('heroFrase'); if (!el) return;
      el.addEventListener('click', function () { el.style.opacity = '0'; setTimeout(function () { window.hubFrase(); el.style.opacity = ''; }, 300); });
    })();

/* ═══ bloco 2 ═══ */
    fiskInitThemeToggle('themeToggle');

    /* ════════════════════════════════════════════════
       INTERNACIONALIZAÇÃO (PT / EN / ES)
    ════════════════════════════════════════════════ */
    /* UMA chave só desde 09/10/2026: `fisk_lang`, lida e gravada pelo kit
       (fiskIdioma / fiskDefinirIdioma). A antiga `fisk-lang` desta página é
       migrada lá dentro. O padrão é português desde 31/10/2026 (auditoria de 30/10). */
    let _lang = (typeof fiskIdioma === 'function') ? fiskIdioma() : 'pt';

    /* 20/01/2027 (Pedro, 03/12/2026): o Abridor de Planners se aposenta e o planner impresso fica sem datas
       (a única data é o placeholder do card, no Portal). O link continua o mesmo: a página do planner-fisk
       manda sozinha para os modelos em branco. Aqui só muda o nome do card. ?depois=1 mostra hoje como fica. */
    var PLANNER_NEUTRO = /[?&]depois=1\b/.test(location.search) || Date.now() >= Date.parse('2027-01-20T00:00:00-03:00');
    const T = {
      pt: {
        subtitle:          'Ferramentas rápidas para o seu dia a dia em sala de aula',
        'pg-title':'Fisk Hub','pg-sub':'Entre com seu nome e senha',
        'pg-tab-login':'Entrar','pg-tab-register':'Criar conta','pg-name':'Seu nome',
        'pg-name-ph':'Selecione seu nome…','pg-fullname':'Nome completo (opcional)',
        'pg-fullname-ph':'Ex.: Maria Fernanda Silva','pg-pass':'Senha','pg-pass2':'Confirmar senha',
        'pg-help':'Sem usuário ou esqueceu a senha? Fale com a direção.','pk-ou':'ou','pk-com':'com','pk-dig':'a digital','pk-entrar':'Entrar','pk-menu':'Ligar {x} neste aparelho','pk-menu-de-novo':'Ligar {x} de novo neste aparelho','pk-conv-t':'Entrar com {x} da próxima vez?','pk-conv-p':'Sem digitar a senha. O rosto e a digital ficam só neste aparelho: a Fisk não recebe nem guarda. Ligue só no SEU celular ou computador, nunca no da escola.','pk-meu':'Este aparelho é meu: ligar','pk-agora-nao':'Agora não','pk-pronto':'Pronto! Da próxima vez, entre com {x}.','pk-erro':'Não deu certo agora. Entre com a senha.','pl-prof':'Sou professor','pl-sec':'Sou da secretaria','pl-dir':'Sou direção','pg-logout':'Sair','pg-loading':'Carregando…','pg-loading-names':'Buscando os professores no servidor…','pg-entering':'Preparando o seu Hub…',
        'pg-pick-name':'Selecione seu nome.','pg-need-pass':'Digite sua senha.','pg-wait':'Aguarde…',
        'pg-short':'Senha muito curta (mínimo 4).','pg-nomatch':'As senhas não conferem.',
        'pg-err':'Erro de conexão. Tente de novo.','pg-hello':'Olá',
        'card-planner-h2': PLANNER_NEUTRO ? 'Planners em branco' : 'Abridor de Planners físicos',
        'prat-aula': 'Em aula', 'prat-docs': 'Documentos', 'prat-outras': 'Outras ferramentas',
        'card-planner-p':  PLANNER_NEUTRO ? 'O planner impresso do aluno, sem datas, para imprimir' : 'Crie o PPT / Planner do aluno com as datas corretas',
        'card-infv-h2': 'Informativo do mês na TV',
        'card-conv-semana-h2': 'Conversação da Semana (AC)',
        'card-conv-semana-p': 'As atividades comunicativas da semana, direto na TV',
        'card-apres-h2': 'O que passou na TV',
        'card-apres-p': 'Que conversação e que informativo cada professor abriu, em que turma e quanto tempo em tela cheia',
        'card-infv-p':  'O informativo da escola passando sozinho, slide por slide, para deixar na TV da sala',
        'card-conv-h2':    'Conversation Maker',
        'card-conv-p':     'Crie Atividades Comunicativas completas e personalizadas',
        'card-answerkeys-h2': 'Answer Keys',
        'card-answerkeys-p':  'Gabaritos das provas dos estágios, do Essentials ao In Focus e Espanhol',
        'card-slides-h2': 'Slide Studio',
        'card-slides-p':  'Acompanhe as apresentações dos seus alunos',
        'card-turmahoje-h2': 'Minha aula',
        'card-turmahoje-p':  'Visão geral de todos os planners da turma',
        'card-corretor-h2':  'MET Practice Test Grader',
        'card-corretor-p':   'Fotografe a folha de respostas e veja a nota',
        'card-acomp-h2':     'Radar do Aluno',
        'card-acomp-p':      'Busque um aluno e veja o radar dele, onde focar e o que fez no portal',
        'card-lessonplan-h2': 'Planejador da Próxima Aula',
        'card-lessonplan-p':  'Ordem de prioridade de atendimento na próxima aula',
        'card-termo-h2':   'Gerador de Termo de Atraso',
        'card-termo-p':    'Gere termos de atraso para alunos com poucos cliques',
        'card-2ndchance-h2': 'Gerador de Notificação 2nd Chance',
        'card-2ndchance-p':  'Envie quando o aluno precisa refazer a prova',
        'card-boletim-h2': 'Gerador de Boletins',
        'card-boletim-p':  'Monte boletins dos alunos rapidamente',
        'card-imprimir-h2': 'Central de Pedidos',
        'card-imprimir-p':  'Seus documentos gerados, os pedidos à secretaria e a resposta dela',
        'card-met-h2':     'Treino MET',
        'card-met-p':      'Pratique para o exame MET com simulados interativos',
        'av-badge':        'Novo',
        'card-av-h2':      'My Avatar',
        'card-av-p':       'Monte o seu avatar e conheça a loja dos alunos. Eles veem o seu avatar na aba Turma.',
        'card-hw-h2':      'A Cerimônia de Seleção',
        'card-hw-p':       'Descubra a sua casa de Hogwarts, a mesma brincadeira que está na tela dos alunos',
        'hw-badge':        'Por tempo limitado',
        'card-apps-h2':     'Aplicativos da Fisk',
        'card-apps-p':      'Qual app serve a qual estágio, e o link para baixar no Android e no iPhone',
        'card-overview-h2': 'Radar da Turma',
        'card-overview-p':  'As cinco habilidades de cada aluno num relance, e onde focar com a turma',
        'card-portal-h2':   'Portal do Aluno (inglês)',
        'fwp-tag': 'NOVO · PARA PROFESSORES', 'fwp-t': 'Meu personagem do Fisk Worlds', 'fwp-d': 'Monte o seu mago ou a sua bruxa para entrar no jogo em 2027', 'fwp-go': 'Montar',
        'fw-tag': 'JOGO 3D · INGLÊS', 'fw-tag-es': 'JOGO 3D · ESPANHOL', 'fw-d': 'Explore o bosque, ajude os moradores e ache segredos', 'fw-jogar': 'Jogar',
        'card-portal-p':    'As ferramentas do aluno em inglês, com Teacher Mode para projetar na TV',
        'card-portal-es-h2':'Portal do Aluno (espanhol)',
        'card-portal-es-p': 'As ferramentas do aluno em espanhol, com Teacher Mode para projetar na TV',
        'card-portal-kids-h2':'Portal Kids',
        'card-portal-kids-p':'Áudios, vídeos e aplicativos dos livros infantis, do Magic Way ao Fun at School',
        'card-portais-h2':'Portal do Aluno', 'card-portais-p':'Inglês, espanhol e kids, com Teacher Mode para projetar na TV', 'portais-en':'Inglês', 'portais-es':'Espanhol', 'portais-kids':'Kids',
        'card-checking-h2': 'Checking Guide',
        'card-checking-p':  'Verifique o aproveitamento do aluno antes de avançar para a próxima lição',
        'card-ecounsel-h2': 'E-counseling',
        'card-ecounsel-p':  'Registre ocorrências e desenvolvimento do aluno',
        'card-tutoria-h2': 'Centro de Estudos',
        'card-tutoria-p':  'Atender, frequência e horários do Centro de Estudos (o Learning Center, o plantão de dúvidas) num lugar só',
        'card-calendario-h2': 'Minha semana',
        'sem-abrir': 'Abrir em tela cheia',
        'caleq-h2': 'Calendário da equipe',
        'caleq-p': 'Eventos da escola, atividades comunicativas da semana e o que enviar às famílias',
        'caleq-dica': 'Passe o mouse (ou toque) num evento para ler tudo.',
        'sem-dica':  'Toque numa aula para ver os alunos, fazer anotações e ver o radar da turma.',
        'infv-t': 'Informativo do mês',
        'infv-s': 'Passando sozinho. Para a TV da sala, use "Abrir na TV".',
        'card-calendario-p':  'Suas aulas, plantões, experimentais e aniversários da semana',
        'card-raftemp-h2': 'RAF temporário',
        'card-raftemp-p':  'Código para o aluno sem RAF entrar no portal',
        'soon':            'Em breve',
        'evt-reuniao':     'Reunião',
        'evt-evento':      'Evento',
        'evt-simulado':    'Simulado',
        'evt-met':         'MET / Siele',
        'evt-treinamento': 'Treinamento',
        'evt-exame':       'Exame / Simulado',
        'evt-familias':    'Alunos e famílias',
        'evt-entrega':     'Entrega',
        'evt-ferias':      'Férias',
        'evt-feriado':     'Feriado',
        'evt-letivo':      'Marco letivo',
        'links-title':     'Links Úteis',
        'link-sgf':        'Portal do Professor (SGF)',
        'link-expo':       'Treinamentos Fundação Fisk',
        'link-interno':    'Treinamentos Internos',
        'link-baamboozle': 'Plataforma Baamboozle',
        'link-cyber':      'Cyber Fisk (aluno)',
        'footer':          'Ferramenta desenvolvida exclusivamente para uso interno das escolas Fisk. A utilização deste sistema e de seu conteúdo por pessoas ou instituições não autorizadas, incluindo professores particulares, é proibida. Desenvolvido por @fiskcacapava e @taubatefisk',
      },
      en: {
        subtitle:          'Quick tools for your day-to-day in the classroom',
        'pg-title':'Fisk Hub','pg-sub':'Sign in with your name and password',
        'pg-tab-login':'Sign in','pg-tab-register':'Create account','pg-name':'Your name',
        'pg-name-ph':'Select your name…','pg-fullname':'Full name (optional)',
        'pg-fullname-ph':'e.g., Maria Fernanda Silva','pg-pass':'Password','pg-pass2':'Confirm password',
        'pg-help':"No account or forgot your password? Talk to the office.",'pk-ou':'or','pk-com':'with','pk-dig':'your fingerprint','pk-entrar':'Sign in','pk-menu':'Turn on {x} on this device','pk-menu-de-novo':'Turn on {x} again on this device','pk-conv-t':'Sign in with {x} next time?','pk-conv-p':'No password to type. Your face and fingerprint stay on this device: Fisk never receives or keeps them. Only turn it on on YOUR phone or computer, never a school one.','pk-meu':'This device is mine: turn on','pk-agora-nao':'Not now','pk-pronto':'Done! Next time, sign in with {x}.','pk-erro':'That did not work. Sign in with your password.','pl-prof':'I am a teacher','pl-sec':'I work at the front office','pl-dir':'I am the principal','pg-logout':'Log out','pg-loading':'Loading…','pg-loading-names':'Fetching the teachers from the server…','pg-entering':'Getting your Hub ready…',
        'pg-pick-name':'Select your name.','pg-need-pass':'Enter your password.','pg-wait':'Please wait…',
        'pg-short':'Password too short (min. 4).','pg-nomatch':"Passwords don't match.",
        'pg-err':'Connection error. Try again.','pg-hello':'Hi',
        'card-planner-h2': PLANNER_NEUTRO ? 'Blank Planners' : 'Printed Planner Opener',
        'prat-aula': 'In class', 'prat-docs': 'Documents', 'prat-outras': 'Other tools',
        'card-planner-p':  PLANNER_NEUTRO ? 'The printed student planner, without dates' : 'Create student planners with the correct dates',
        'card-infv-h2': 'Monthly newsletter on the TV',
        'card-conv-semana-h2': 'Conversation of the Week (CA)',
        'card-conv-semana-p': "This week's communicative activities, on the TV",
        'card-apres-h2': 'What played on the TV',
        'card-apres-p': 'Which conversation and newsletter each teacher opened, in which class and how long in full screen',
        'card-infv-p':  'The school newsletter playing by itself, slide by slide, to leave on the classroom TV',
        'card-conv-h2':    'Conversation Maker',
        'card-conv-p':     'Create complete, personalized Communicative Activities',
        'card-answerkeys-h2': 'Answer Keys',
        'card-answerkeys-p':  'Test answer keys for every stage, from Essentials to In Focus and Spanish',
        'card-slides-h2': 'Slide Studio',
        'card-slides-p':  'Follow your students\' presentations',
        'card-turmahoje-h2': 'My Class',
        'card-turmahoje-p':  'An overview of every planner in the class',
        'card-corretor-h2':  'MET Practice Test Grader',
        'card-corretor-p':   'Photograph the answer sheet and get the score',
        'card-acomp-h2':     'Student Radar',
        'card-acomp-p':      'Search a student and see their radar, where to focus and what they did on the portal',
        'card-lessonplan-h2': 'Next Class Planner',
        'card-lessonplan-p':  'Attendance priority order for the next class',
        'card-termo-h2':   'Late Notice Generator',
        'card-termo-p':    'Generate late notices for students in just a few clicks',
        'card-2ndchance-h2': '2nd Chance Notification Generator',
        'card-2ndchance-p':  'Send it when the student needs to take the test again',
        'card-boletim-h2': 'Report Card Generator',
        'card-boletim-p':  'Build student report cards quickly',
        'card-imprimir-h2': 'Requests center',
        'card-imprimir-p':  'Your generated documents, front desk requests and their replies',
        'card-met-h2':     'MET Drills',
        'card-met-p':      'Practice for the MET exam with interactive simulations',
        'av-badge':        'New',
        'card-av-h2':      'My Avatar',
        'card-av-p':       'Build your avatar and get to know your students’ shop. They see your avatar in the Class tab.',
        'card-hw-h2':      'The Sorting Ceremony',
        'card-hw-p':       'Find your Hogwarts house, the same game your students have on their screens',
        'hw-badge':        'Limited time',
        'card-apps-h2':     'Fisk apps',
        'card-apps-p':      'Which app belongs to which level, and where to download it on Android and iPhone',
        'card-overview-h2': 'Class Radar',
        'card-overview-p':  'Every student\'s five skills at a glance, and where to focus with the class',
        'card-portal-h2':   'Student Portal (English)',
        'fwp-tag': 'NEW · FOR TEACHERS', 'fwp-t': 'My Fisk Worlds character', 'fwp-d': 'Build your wizard or witch to join the game in 2027', 'fwp-go': 'Build',
        'fw-tag': '3D GAME · ENGLISH', 'fw-tag-es': '3D GAME · SPANISH', 'fw-d': 'Explore the woods, help the neighbors and find secrets', 'fw-jogar': 'Play',
        'card-portal-p':    'The student tools in English, with Teacher Mode to project on the TV',
        'card-portal-es-h2':'Student Portal (Spanish)',
        'card-portal-es-p': 'The student tools in Spanish, with Teacher Mode to project on the TV',
        'card-portal-kids-h2':'Kids Portal',
        'card-portal-kids-p':'Audio, videos and apps of the kids books, from Magic Way to Fun at School',
        'card-portais-h2':'Student Portal', 'card-portais-p':'English, Spanish and kids, with Teacher Mode to project on the TV', 'portais-en':'English', 'portais-es':'Spanish', 'portais-kids':'Kids',
        'card-checking-h2': 'Checking Guide',
        'card-checking-p':  'Verify student progress before moving on to the next lesson',
        'card-ecounsel-h2': 'E-counseling',
        'card-ecounsel-p':  'Log incidents and student development',
        'card-tutoria-h2': 'Learning Center',
        'card-tutoria-p':  'Attend, attendance and schedule of the Learning Center (the tutoring sessions), all in one place',
        'card-calendario-h2': 'My week',
        'sem-abrir': 'Open full screen',
        'caleq-h2': 'Team calendar',
        'caleq-p': 'School events, this week’s conversation activities and what to send to families',
        'caleq-dica': 'Hover over (or tap) an event to read it all.',
        'sem-dica':  'Tap a class to see the students, take notes and see the class radar.',
        'infv-t': 'Monthly newsletter',
        'infv-s': 'Playing by itself. For the classroom TV, use "Abrir na TV".',
        'card-calendario-p':  'Your classes, tutoring shifts, trial classes and birthdays this week',
        'card-raftemp-h2': 'Temporary RAF',
        'card-raftemp-p':  'A code so a student without a RAF can log in to the portal',
        'soon':            'Coming soon',
        'evt-reuniao':     'Meeting',
        'evt-evento':      'Event',
        'evt-simulado':    'Mock Exam',
        'evt-met':         'MET / SIELE',
        'evt-treinamento': 'Training',
        'evt-exame':       'Exam / Mock',
        'evt-familias':    'Students & families',
        'evt-entrega':     'Deadline',
        'evt-ferias':      'Time off',
        'evt-feriado':     'Holiday',
        'evt-letivo':      'School milestone',
        'links-title':     'Useful Links',
        'link-sgf':        'Teacher Portal (SGF)',
        'link-expo':       'Fisk Foundation Training',
        'link-interno':    'Internal Training',
        'link-baamboozle': 'Baamboozle Platform',
        'link-cyber':      'Cyber Fisk (student)',
        'footer':          'Tool developed exclusively for internal use at Fisk schools. Use of this system and its content by unauthorized persons or institutions, including private teachers, is prohibited. Developed by @fiskcacapava and @taubatefisk',
      },
      es: {
        subtitle:          'Herramientas rápidas para tu día a día en el aula',
        'pg-title':'Fisk Hub','pg-sub':'Entra con tu nombre y contraseña',
        'pg-tab-login':'Entrar','pg-tab-register':'Crear cuenta','pg-name':'Tu nombre',
        'pg-name-ph':'Selecciona tu nombre…','pg-fullname':'Nombre completo (opcional)',
        'pg-fullname-ph':'Ej.: María Fernanda Silva','pg-pass':'Contraseña','pg-pass2':'Confirmar contraseña',
        'pg-help':'¿Sin usuario u olvidaste tu contraseña? Habla con la dirección.','pk-ou':'o','pk-com':'con','pk-dig':'la huella','pk-entrar':'Entrar','pk-menu':'Activar {x} en este dispositivo','pk-menu-de-novo':'Activar {x} de nuevo en este dispositivo','pk-conv-t':'¿Entrar con {x} la próxima vez?','pk-conv-p':'Sin escribir la contraseña. Tu rostro y tu huella se quedan en este aparato: Fisk no los recibe ni los guarda. Actívalo solo en TU celular o computadora, nunca en una de la escuela.','pk-meu':'Este aparato es mío: activar','pk-agora-nao':'Ahora no','pk-pronto':'¡Listo! La próxima vez, entra con {x}.','pk-erro':'No funcionó. Entra con la contraseña.','pl-prof':'Soy profesor','pl-sec':'Soy de la secretaría','pl-dir':'Soy dirección','pg-logout':'Salir','pg-loading':'Cargando…','pg-loading-names':'Buscando a los profesores en el servidor…','pg-entering':'Preparando tu Hub…',
        'pg-pick-name':'Selecciona tu nombre.','pg-need-pass':'Escribe tu contraseña.','pg-wait':'Espera…',
        'pg-short':'Contraseña muy corta (mín. 4).','pg-nomatch':'Las contraseñas no coinciden.',
        'pg-err':'Error de conexión. Inténtalo de nuevo.','pg-hello':'Hola',
        'card-planner-h2': PLANNER_NEUTRO ? 'Planners en blanco' : 'Abridor de Planners físicos',
        'prat-aula': 'En clase', 'prat-docs': 'Documentos', 'prat-outras': 'Otras herramientas',
        'card-planner-p':  PLANNER_NEUTRO ? 'El planner impreso del alumno, sin fechas' : 'Crea planners del alumno con las fechas correctas',
        'card-infv-h2': 'Informativo del mes en la TV',
        'card-conv-semana-h2': 'Conversación de la Semana (AC)',
        'card-conv-semana-p': 'Las actividades comunicativas de la semana, en la TV',
        'card-apres-h2': 'Lo que pasó en la TV',
        'card-apres-p': 'Qué conversación e informativo abrió cada profesor, en qué grupo y cuánto tiempo en pantalla completa',
        'card-infv-p':  'El informativo de la escuela pasando solo, diapositiva por diapositiva, para dejar en la TV del aula',
        'card-conv-h2':    'Conversation Maker',
        'card-conv-p':     'Crea Actividades Comunicativas completas y personalizadas',
        'card-answerkeys-h2': 'Answer Keys',
        'card-answerkeys-p':  'Claves de las pruebas de cada etapa, de Essentials a In Focus y Español',
        'card-slides-h2': 'Slide Studio',
        'card-slides-p':  'Acompaña las presentaciones de tus alumnos',
        'card-turmahoje-h2': 'Mi clase',
        'card-turmahoje-p':  'Vista general de todos los planners del grupo',
        'card-corretor-h2':  'MET Practice Test Grader',
        'card-corretor-p':   'Fotografía la hoja de respuestas y ve la nota',
        'card-acomp-h2':     'Radar del Alumno',
        'card-acomp-p':      'Busca un alumno y ve su radar, dónde enfocarse y lo que hizo en el portal',
        'card-lessonplan-h2': 'Planificador de la Próxima Clase',
        'card-lessonplan-p':  'Orden de prioridad de atención para la próxima clase',
        'card-termo-h2':   'Generador de Aviso de Atraso',
        'card-termo-p':    'Genera avisos de atraso para alumnos en pocos clics',
        'card-2ndchance-h2': 'Generador de Notificación 2nd Chance',
        'card-2ndchance-p':  'Envíalo cuando el alumno necesita repetir el examen',
        'card-boletim-h2': 'Generador de Boletines',
        'card-boletim-p':  'Genera boletines de alumnos rápidamente',
        'card-imprimir-h2': 'Central de Pedidos',
        'card-imprimir-p':  'Tus documentos generados, los pedidos a la secretaría y su respuesta',
        'card-met-h2':     'Entrenamiento MET',
        'card-met-p':      'Practica para el examen MET con simulacros interactivos',
        'av-badge':        'Nuevo',
        'card-av-h2':      'Mi Avatar',
        'card-av-p':       'Arma tu avatar y conoce la tienda de tus alumnos. Ellos ven tu avatar en la pestaña Clase.',
        'card-hw-h2':      'La Ceremonia de Selección',
        'card-hw-p':       'Descubre tu casa de Hogwarts, el mismo juego que tus alumnos tienen en pantalla',
        'hw-badge':        'Por tiempo limitado',
        'card-apps-h2':     'Aplicaciones de Fisk',
        'card-apps-p':      'Qué app sirve a cada nivel, y el enlace para descargar en Android y iPhone',
        'card-overview-h2': 'Radar del Grupo',
        'card-overview-p':  'Las cinco habilidades de cada alumno de un vistazo, y dónde enfocarse con el grupo',
        'card-portal-h2':   'Portal del Alumno (inglés)',
        'fwp-tag': 'NUEVO · PARA PROFESORES', 'fwp-t': 'Mi personaje de Fisk Mundo', 'fwp-d': 'Arma tu mago o tu bruja para entrar al juego en 2027', 'fwp-go': 'Armar',
        'fw-tag': 'JUEGO 3D · INGLÉS', 'fw-tag-es': 'JUEGO 3D · ESPAÑOL', 'fw-d': 'Explora el bosque, ayuda a los vecinos y encuentra secretos', 'fw-jogar': 'Jugar',
        'card-portal-p':    'Las herramientas del alumno en inglés, con Modo Profesor para proyectar en la TV',
        'card-portal-es-h2':'Portal del Alumno (español)',
        'card-portal-es-p': 'Las herramientas del alumno en español, con Modo Profesor para proyectar en la TV',
        'card-portal-kids-h2':'Portal Kids',
        'card-portal-kids-p':'Audios, videos y aplicaciones de los libros infantiles, de Magic Way a Fun at School',
        'card-portais-h2':'Portal del Alumno', 'card-portais-p':'Inglés, español y kids, con Modo Profesor para proyectar en la TV', 'portais-en':'Inglés', 'portais-es':'Español', 'portais-kids':'Kids',
        'card-checking-h2': 'Checking Guide',
        'card-checking-p':  'Verifica el aprovechamiento del alumno antes de avanzar a la próxima lección',
        'card-ecounsel-h2': 'E-counseling',
        'card-ecounsel-p':  'Registra incidencias y el desarrollo del alumno',
        'card-tutoria-h2': 'Centro de Estudios',
        'card-tutoria-p':  'Atender, asistencia y horarios del Centro de Estudios (el Learning Center, la tutoría) en un solo lugar',
        'card-calendario-h2': 'Mi semana',
        'sem-abrir': 'Abrir en pantalla completa',
        'caleq-h2': 'Calendario del equipo',
        'caleq-p': 'Eventos de la escuela, actividades comunicativas de la semana y qué enviar a las familias',
        'caleq-dica': 'Pasa el mouse (o toca) un evento para leerlo todo.',
        'sem-dica':  'Toca una clase para ver a los alumnos, tomar notas y ver el radar del grupo.',
        'infv-t': 'Informativo del mes',
        'infv-s': 'Pasando solo. Para la TV del aula, usa "Abrir na TV".',
        'card-calendario-p':  'Tus clases, tutorías, clases de prueba y cumpleaños de la semana',
        'card-raftemp-h2': 'RAF temporal',
        'card-raftemp-p':  'Un código para que el alumno sin RAF entre al portal',
        'soon':            'Próximamente',
        'evt-reuniao':     'Reunión',
        'evt-evento':      'Evento',
        'evt-simulado':    'Simulacro',
        'evt-met':         'MET / SIELE',
        'evt-treinamento': 'Capacitación',
        'evt-exame':       'Examen / Simulacro',
        'evt-familias':    'Alumnos y familias',
        'evt-entrega':     'Entrega',
        'evt-ferias':      'Vacaciones',
        'evt-feriado':     'Feriado',
        'evt-letivo':      'Hito escolar',
        'links-title':     'Links Útiles',
        'link-sgf':        'Portal del Profesor (SGF)',
        'link-expo':       'Capacitación Fundación Fisk',
        'link-interno':    'Capacitación Interna',
        'link-baamboozle': 'Plataforma Baamboozle',
        'link-cyber':      'Cyber Fisk (alumno)',
        'footer':          'Herramienta desarrollada exclusivamente para uso interno de las escuelas Fisk. El uso de este sistema y su contenido por personas o instituciones no autorizadas, incluidos los profesores particulares, está prohibido. Desarrollado por @fiskcacapava y @taubatefisk',
      },
    };

    function tr(key) { return (T[_lang] || T.pt)[key] || key; }

    function applyLang(lang) {
      _lang = lang;
      if (typeof fiskDefinirIdioma === 'function') fiskDefinirIdioma(lang);
      document.getElementById('htmlRoot').lang = lang === 'pt' ? 'pt-BR' : lang;
      document.querySelectorAll('[data-i18n]').forEach(function(el) {
        var val = tr(el.dataset.i18n);
        if (val && typeof val === 'string') el.textContent = val;
      });
      /* placeholder de campo: textContent não serve, é atributo */
      document.querySelectorAll('[data-i18n-ph]').forEach(function(el) {
        var val = tr(el.dataset.i18nPh);
        if (val && typeof val === 'string') el.placeholder = val;
      });
      document.querySelectorAll('.lang-btn').forEach(function(btn) {
        btn.classList.toggle('is-active', btn.dataset.lang === lang);
      });
    }

    /* O CALENDÁRIO ANTIGO DA HOME SAIU em 31/10/2026 (auditoria de 30/10, A4): estava fora do ar desde 03/08 e ainda
       chamava calList duas vezes por abertura. O calendário do professor é a Minha semana (calendario.html). Código no git. */
    /* O Conversation Maker fica em outro domínio (vercel.app) e não enxerga
       o localStorage daqui — o tema atual vai na URL, e o token de sessão do
       professor (SSO) vai no fragmento #proftok= (fragmento não chega a
       servidores/logs; mesmo padrão do #dirtok= do Painel da Direção). */
    (function(){
      var cm=document.querySelector('a[href^="https://conversation-maker"]');
      if(!cm) return;
      function sync(){
        var tok='';
        try{
          var s=JSON.parse(localStorage.getItem('fisk_prof')||'null');
          if(s&&s.token) tok='#proftok='+encodeURIComponent(s.token);
        }catch(e){}
        cm.href='https://conversation-maker.vercel.app/?theme='+(document.body.classList.contains('theme-dark')?'dark':'light')+tok;
      }
      sync(); window._cmSync=sync;
      var tg=document.getElementById('themeToggle');
      if(tg) tg.addEventListener('click', function(){ setTimeout(sync, 0); });
    })();

    (function initLang() {
      applyLang(_lang);
      /* o seletor do hero virou item do menu do professor; o do login (que
         aparece antes de existir sessão) continua onde estava */
    })();

    /* ════════════════════════════════════════════════
       PORTA DE ACESSO DO PROFESSOR (login por nome + senha)
       Backend: Fisk Hub — Dados (Apps Script). Senha só como hash no servidor.
    ════════════════════════════════════════════════ */
    (function profGate(){
      var EP = 'https://script.google.com/macros/s/AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1/exec';
      var $ = function(id){ return document.getElementById(id); };
      var sel = $('pgNome'), msg = $('pgMsg'), sub = $('pgSubmit');
      var mode = 'login';

      function saved(){ try{ return JSON.parse(localStorage.getItem('fisk_prof')||'null'); }catch(e){ return null; } }

      function setPlaceholders(){
        $('pgFull').placeholder = tr('pg-fullname-ph');
        var first = sel.options[0];
        if (first && first.disabled) first.textContent = tr('pg-name-ph');
      }

      /* o professor trocou de idioma no menu: a home inteira acompanha, e a
         barra da direção/visita também (o "Sair" dela vem do dicionário) */
      function trocaIdioma(lang){
        applyLang(lang);
        if (window.hubFrase) window.hubFrase();
        if (window.pintaProxAula) window.pintaProxAula();
        if (window.pintaMaisUsadas) window.pintaMaisUsadas();
        fillBar(saved());
      }

      function fillBar(prof){
        if (!prof) return;
        var esc = String(prof.escolas || prof.escola || '').replace(/,/g, ' + ');
        var visita = !!prof.viewingAs;
        $('profBarName').textContent = (visita ? '👁 vendo como ' : '👤 ') + (prof.name || '') + (esc ? ' · ' + esc : '');
        var bar = $('profBar');
        if (bar) bar.classList.toggle('is-visita', visita);
        /* Identidade e "sair" agora vivem no menu do topo, igual às ferramentas.
           Esta barra só continua na tela quando tem algo que o menu não faz:
           avisar que é uma VISITA da direção, ou oferecer o "ver como". */
        if (bar) bar.classList.toggle('is-oculta', !visita && !prof.master);
        var out = $('profLogout');
        if (out) out.textContent = visita ? 'Sair da visão' : tr('pg-logout');
      }

      /* ── Acesso master: diretor "veste a camisa" de um professor sem login ──
         _actingProf() = quem os dashboards devem mostrar: o professor escolhido
         no seletor (só p/ diretor) ou a própria conta (professor comum). */
      var PROF_AWARE = ['2nd-chance.html','termo-atraso.html','visao-geral.html'];   /* planejador.html aposentado em 26/10/2026 */
      function actingSaved(){ try{ return JSON.parse(localStorage.getItem('fisk_actas')||'null'); }catch(e){ return null; } }
      window._actingProf = function(){
        var sv = saved(); if (!sv) return null;
        if (sv.master){ var a = actingSaved(); return (a && a.name) ? a : null; }
        return sv;
      };
      // aponta os atalhos das ferramentas p/ o professor efetivo (pré-seleção; nunca trava)
      /* O CORRETOR DO SIMULADO MET (19/09/2026): nasceu só para a direção; aberto para todos os professores no mesmo
         dia, depois do teste do Pedro com folhas reais. `false` volta ao piloto (a mesma chave mora na corretor-met.html) */
      var CORRETOR_ABERTO = true;
      var CORRETOR_PILOTO = ['PEDRO (DIREÇÃO)'];
      /* MY AVATAR DO PROFESSOR: aberto a todos desde 15/10/2026 (por escola, no horário dos alunos). A trava por data
         (AVATAR_ABRE_EM) saiu em 31/10/2026 (auditoria de 30/10, B8): ela escondia o card de quem está sem escola na _profs. */
      function normPiloto(v){ return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
      function updateToolLinks(){
        /* o card do Wrapped decide de novo a cada login e a cada "ver como" (o login não recarrega a página) */
        try{ if (window.fiskWrappedCard) window.fiskWrappedCard(); }catch(e){}
        try{ if (window.fiskLeituraCard) window.fiskLeituraCard(); }catch(e){}
        try{ if (window.fiskConvCard) window.fiskConvCard(); }catch(e){}
        var sv0 = saved(), th = document.querySelector('a.card-turmahoje');
        /* A MINHA AULA É DE TODOS desde 17/09/2026; a trava do lançamento (datas por escola e o piloto) saiu em
           31/10/2026 (auditoria de 30/10, M5): ela escondia o card em silêncio de quem está sem escola na _profs.
           Agora o card aparece sempre, e quem está sem escola lê o aviso nele, com a porta (a direção). */
        if (th) {
          th.style.display = sv0 ? '' : 'none';
          var semEscola = !!(sv0 && !sv0.master && !String(sv0.escolas || sv0.escola || '').trim());
          var av = th.querySelector('.card-sem-escola');
          if (semEscola && !av) {
            av = document.createElement('small'); av.className = 'card-sem-escola';
            av.style.cssText = 'display:block;margin-top:.2rem;padding:.35rem .55rem;border-radius:8px;background:#fdf6e6;color:#7a5a12;font-size:.8rem;font-weight:700;line-height:1.35';
            av.textContent = '⚠️ Sua conta está sem escola cadastrada: peça à direção para cadastrar sua escola. Até lá, escolha a escola e o professor na cascata.';
            th.appendChild(av);
          } else if (!semEscola && av) av.remove();
        }
        var cmet = document.querySelector('a.card-corretor');
        if (cmet) cmet.style.display = (sv0 && (CORRETOR_ABERTO || sv0.master || sv0.director || CORRETOR_PILOTO.some(function(n){ return normPiloto(sv0.name) === normPiloto(n); }))) ? '' : 'none';
        /* o gravador dos vídeos de explicação (15/12/2026): só a direção e o Alex; o servidor também confere (Gravador.js) */
        var cgr = document.getElementById('chip-gravador');
        if (cgr) cgr.style.display = (sv0 && (sv0.master || sv0.director || /^alex\b/i.test(String(sv0.name || '').trim()))) ? '' : 'none';
        var cnt = document.querySelector('a.card-noticias');
        if (cnt){
          /* "Em breve" para os professores (Pedro, 16/11/2026): o card aparece cinza, sem link; só a direção entra.
             O servidor também barra (NT_ABERTO, Noticias.js). */
          /* a Turma da Equipe Fisk (11/12/2026): todo professor entra, mas o servidor só o deixa publicar nela (soEquipe) */
          var NT_EQUIPE = true;
          var ntAberto = !!(sv0 && (sv0.master || NT_EQUIPE));
          cnt.style.display = sv0 ? '' : 'none';
          cnt.classList.toggle('is-soon', !ntAberto);
          cnt.setAttribute('href', ntAberto ? 'noticias.html' : '#');
          if (ntAberto){ cnt.removeAttribute('aria-disabled'); cnt.removeAttribute('tabindex'); }
          else { cnt.setAttribute('aria-disabled', 'true'); cnt.setAttribute('tabindex', '-1'); }
          var ntb = cnt.querySelector('.badge'); if (ntb) ntb.hidden = ntAberto;
        }
        var avc = document.getElementById('card-avatar');
        if (avc){
          var avAberto = !!sv0;
          avc.classList.toggle('is-soon', !avAberto);
          avc.style.display = avAberto ? '' : 'none';   /* surpresa para os professores (Pedro, 17/09/2026): nem o "Em breve" aparece */
          avc.setAttribute('href', avAberto ? 'avatar.html' : '#');
          if (avAberto){ avc.removeAttribute('aria-disabled'); avc.removeAttribute('tabindex'); }
          else { avc.setAttribute('aria-disabled', 'true'); avc.setAttribute('tabindex', '-1'); }
          var avb = avc.querySelector('.badge'); if (avb) avb.hidden = avAberto;
        }
        var p = window._actingProf();
        document.querySelectorAll('main.grid a.card, .md-cta').forEach(function(a){
          if (!a.getAttribute('data-base')){ a.setAttribute('data-base', (a.getAttribute('href')||'').split('?')[0].split('#')[0]); }
          var base = a.getAttribute('data-base') || '';
          if (PROF_AWARE.indexOf(base.split('/').pop()) === -1) return;
          if (p && p.name){
            var esc = String(p.escolas||p.escola||'').split(',')[0].trim();
            a.href = base + '?escola=' + encodeURIComponent(esc) + '&prof=' + encodeURIComponent(p.name);
          } else { a.href = base; }
        });
      }
      function setupActAs(){
        var sb = $('profActAs'); if (!sb) return;
        sb.hidden = false;
        fiskFetch(EP+'?action=profList').then(function(res){
          var ps = ((res&&res.profs)||[]).filter(function(p){ return !p.director; })
            .sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'pt-BR'); });
          var cur = (actingSaved()||{}).name || '';
          sb.innerHTML = '<option value="">👥 Ver como professor…</option>' +
            ps.map(function(p){
              var nm = String(p.name).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
              return '<option value="'+nm+'" data-esc="'+String(p.escolas||'').replace(/"/g,'&quot;')+'"'+(p.name===cur?' selected':'')+'>'+nm+' · '+p.escolas+'</option>';
            }).join('');
        }).catch(function(){});
        sb.onchange = function(){
          var opt = sb.options[sb.selectedIndex];
          try{
            if (!sb.value) localStorage.removeItem('fisk_actas');
            else localStorage.setItem('fisk_actas', JSON.stringify({ name:sb.value, escolas:opt.getAttribute('data-esc')||'' }));
            localStorage.removeItem('fisk_minidash');
          }catch(e){}
          updateToolLinks();
        };
      }

      function enter(prof){
        try{ localStorage.setItem('fisk_prof', JSON.stringify(prof)); }catch(e){}
        /* o menu da Minha aula começa a vir já no login, por trás (assets/fisk-pre-aula.js, 29/11/2026) */
        try{ if (window.FiskPreAula && FiskPreAula.menu) setTimeout(FiskPreAula.menu, 0); }catch(e){}
        /* o logo do topo segue quem entrou: a direção (master) volta ao Painel da Direção (fisk-shared.js) */
        try{ if (window.fiskLigaLogo) window.fiskLigaLogo(); }catch(e){}
        document.body.classList.remove('prof-out');
        document.body.classList.add('prof-in'); if (window._avisosLiga) window._avisosLiga();
        fillBar(prof);
        /* mesmo menu das ferramentas, no mesmo canto. O idioma voltou ao
           menu em 09/10/2026 (saíra em 23/09): o kit desenha o seletor em
           toda página, e só aqui ele troca na hora, pelo `onIdioma`.
           Respeita o "sair da visão" da direção. */
        if (typeof fiskInitUserMenu === 'function') {
          fiskInitUserMenu({
            onIdioma: trocaIdioma,
            onSair: function(){ $('profLogout').click(); }
          });
        }
        if (prof && prof.master) setupActAs();
        updateToolLinks();
        if (window._cmSync) window._cmSync(); // re-monta o link do Conversation Maker com o token novo
        registrarHome();
        perfilVerifica(prof);
      }
      /* a troca de perfil: pergunta ao servidor se esta conta tem a outra metade ("NOME (SEC)") */
      function perfilVerifica(prof){
        var box = $('perfilTroca'); if (!box) return; box.style.display = 'none';
        if (!prof || !prof.token || prof.viewingAs || prof.master) return;
        post({ action:'perfilTroca', de:'prof', token: prof.token, so: true }).then(function(r){
          if (r && r.ok && r.gemeo) box.style.display = 'inline-flex';
        }).catch(function(){});
      }
      $('perfilIrSec').addEventListener('click', function(){
        var s = saved(), b = this; if (!s || !s.token) return;
        b.disabled = true; b.textContent = 'Abrindo…';
        post({ action:'perfilTroca', de:'prof', token: s.token }).then(function(r){
          if (r && r.ok && r.token) { location.href = 'https://portalfisk.com.br/secretaria.html#sectok=' + encodeURIComponent(r.token); return; }
          b.disabled = false; b.textContent = '🗂️ Secretaria'; alert((r && r.error) || 'Não consegui abrir a secretaria.');
        }).catch(function(){ b.disabled = false; b.textContent = '🗂️ Secretaria'; alert('Erro de conexão.'); });
      });

      /* A home também é uma "ferramenta" no painel de uso da direção: sem ela
         o tempo logado só começaria a contar quando o professor abrisse a
         primeira ferramenta, e quem só passa para ver o mini-dash não
         apareceria em lugar nenhum. */
      /* ══ A IDENTIDADE ATRAVESSA PARA O PORTAL (23/09/2026) ═══════════════
         O card do Portal abre a chave de SALA `0000-000`, compartilhada por
         toda a equipe: o que o professor faz lá dentro não tinha dono. O `pt`
         leva o token da sessão DESTE Hub, e serve para uma coisa só — o
         registro de uso ganhar nome. A sessão de lá continua sendo a de sala,
         e nada do que ele faz vira dado de aluno.
         Vai no FRAGMENTO, nunca na query: fragmento o navegador não envia ao
         servidor nem põe no Referer, a mesma regra do RAF do aluno. */
      function levaIdentidadeAoPortal(){
        var s = (typeof fiskSessao === 'function') ? fiskSessao() : null;
        if (!s || !s.token) return;
        /* um card por curso desde 23/09/2026: o `curso` continua no endereço,
           senão o professor de espanhol cairia na visão de inglês */
        [['card-portal', 'en'], ['card-portal-es', 'es']].forEach(function (par) {
          var card = document.getElementById(par[0]);
          if (!card) return;
          card.href = 'https://portalfisk.com.br/#raf=0000-000&curso=' + par[1] +
                      '&pt=' + encodeURIComponent(s.token);
        });
        /* a faixa do Fisk Worlds / Fisk Mundo: só com a sessão, que é o que guarda o jogo do professor */
        [['fw-hub-en', 'en'], ['fw-hub-es', 'es']].forEach(function (par) {
          var f = document.getElementById(par[0]);
          if (f) f.href = 'https://portalfisk.com.br/#raf=0000-000&curso=' + par[1] + '&ir=worlds&pt=' + encodeURIComponent(s.token);
        });
        /* o Slide Studio: a página dos trabalhos dos alunos no portal, já com a sessão (é ela que o servidor confere para
           mostrar e deixar anotar). `ver=prof` abre direto na lista dos trabalhos. */
        var cs = document.getElementById('card-slides');
        if (cs) { cs.href = fiskSlidesUrl(s.token, ''); if (!cs.dataset.uso) { cs.dataset.uso = '1'; cs.addEventListener('click', function () { if (typeof fiskRegistrarUso === 'function') fiskRegistrarUso('Slide Studio', 'slide-studio'); }); } }
        var fwHub = document.getElementById('fwHub');
        if (fwHub) fwHub.hidden = false;
      }
      /* o endereço do Slide Studio do professor; com `doc`, abre direto a revisão daquele trabalho (o link do aviso) */
      function fiskSlidesUrl(token, doc) {
        return 'https://portalfisk.com.br/slides/#raf=0000-000&ver=prof' + (doc ? '&abre=' + encodeURIComponent(doc) : '') + '&pt=' + encodeURIComponent(token || '');
      }
      window.fiskSlidesUrl = fiskSlidesUrl;

      function registrarHome(){
        /* o Hub sem internet: a home guarda a si e às páginas da aula (fiskOfflineLiga, no kit; só a direção até janeiro) */
        if (typeof fiskOfflineLiga === 'function') fiskOfflineLiga(['turma-de-hoje.html', 'conversacao.html']);
        levaIdentidadeAoPortal();
        if (typeof fiskRegistrarUso === 'function') fiskRegistrarUso('Fisk Hub (início)', 'hub-inicio');
        avisoNovidade();
        cortinaDoAvatar();
        // campanha da direção, se houver alguma no ar para a equipe
        if (typeof fiskCampanha === 'function') fiskCampanha();
      }

      /* ══ CORTINA DE AVISO AO PROFESSOR ═══════════════════════════════════
         A tela cheia que conta ao professor o que mudou na ferramenta dele.
         Aparece UMA VEZ por professor (ciência em `fisk_aviso_<id>_<nome>`,
         no aparelho) e some sozinha depois de `ate`.

         FALHA FECHADA, ao contrário da cortina do aluno: qualquer defeito
         (data torta, sessão sem nome, sem localStorage) simplesmente NÃO
         mostra o aviso e o Hub abre inteiro. Cortina que trava o professor no
         meio da aula é pior do que aviso não lido.

         NOS TRÊS IDIOMAS do Hub, e não só em português: o professor pode ter
         escolhido `en` ou `es` no menu (`fiskIdioma()`; o padrão é `pt` desde
         31/10/2026), e um aviso só em português apareceria em outra língua
         que não a da tela. Segue o `_lang` do momento em que abre.

         ⚠️ A SENHA APARECE AQUI, e por isso ela não está escrita em texto no
         fonte: o Hub é servido pelo GitHub Pages e a página é pública, então
         `Ctrl+F ksif` acharia. Os códigos abaixo são OFUSCAÇÃO, não segredo —
         quem ler o JavaScript com atenção monta a palavra em dez segundos. É
         o mesmo nível de proteção da própria trava (ver o comentário do
         `prova` no config.js do Portal do Aluno): atrito, não cofre. */
      /* ⚠️ É UMA LISTA, e não um aviso só (05/09/2026). Com um objeto único,
         publicar a novidade seguinte apagava a anterior para quem ainda não
         tinha entrado — foi exatamente o que aconteceu na cortina do aluno, e o
         conserto lá foi este. Mostra o PRIMEIRO da lista que esteja na janela
         de datas e que este professor ainda não tenha confirmado; o outro
         espera a próxima entrada, porque duas cortinas seguidas são parede.
         Ordem da lista = ordem de prioridade.

         Os campos `lista`, `senha`, `cuidado`, `p3` e `link` são OPCIONAIS: o
         desenho só escreve o que o aviso trouxer. */
      /* O MY AVATAR DO PROFESSOR (15/10/2026, pedido do Pedro: "faz uma cortina para os professores também"). Esta abre
         em CORTINA de verdade (as outras desta lista viraram recado do Buddy em 06/10), só para quem já tem o avatar
         aberto (desde 15/10/2026) e uma vez por professor. Ela também entra na lista, e o
         Buddy mostra o mesmo aviso: confirmar num lugar confirma no outro (a mesma chave do aparelho). */
      var AVISO_AVATAR = {
        id: 'my-avatar-prof-2026-10',
        desde: '2026-10-15', ate: '2026-11-15',
        link: { href: 'avatar.html' },
        pt: { selo:'Novidade ✨',
              t:'O My Avatar chegou para você e para os seus alunos 🧸',
              p1:'Monte o <b>seu avatar</b> aqui no Hub: escolha o personagem (Buddy, Angel, Jinny ou Jolly) e vista com as roupas, os acessórios e as skins da loja. O professor tem um orçamento próprio de Fisk Dólares, que não sai de nenhum aluno.',
              p2:'Os seus alunos também ganharam o My Avatar no Portal do Aluno: compram itens com os Fisk Dólares das atividades, e as atividades de filme dão itens especiais daquele filme. Na aba <b>Turma</b> do avatar deles aparece o <b>seu</b> avatar, com o seu nome, no destaque "Seu professor". Capriche! 😉',
              btnLink:'Montar o meu avatar 🧸', btn:'Entendi 👍' },
        en: { selo:'What’s new ✨',
              t:'My Avatar is here, for you and for your students 🧸',
              p1:'Build <b>your avatar</b> here in the Hub: pick a character (Buddy, Angel, Jinny or Jolly) and dress it with clothes, accessories and skins from the shop. Teachers get their own Fisk Dollar budget, which never comes from a student.',
              p2:'Your students got My Avatar in the Student Portal too: they buy items with the Fisk Dollars from their activities, and movie activities give special items from that movie. In the <b>Class</b> tab of their avatar, <b>your</b> avatar shows up with your name, under "Your teacher". Make it a good one! 😉',
              btnLink:'Build my avatar 🧸', btn:'Got it 👍' },
        es: { selo:'Novedad ✨',
              t:'Mi Avatar llegó para ti y para tus alumnos 🧸',
              p1:'Arma <b>tu avatar</b> aquí en el Hub: elige el personaje (Buddy, Angel, Jinny o Jolly) y vístelo con la ropa, los accesorios y las apariencias de la tienda. El profesor tiene su propio presupuesto de Fisk Dólares, que no sale de ningún alumno.',
              p2:'Tus alumnos también recibieron Mi Avatar en el Portal del Alumno: compran ítems con los Fisk Dólares de las actividades, y las actividades de video regalan ítems especiales de ese video. En la pestaña <b>Clase</b> de su avatar aparece <b>tu</b> avatar, con tu nombre, en el destacado "Tu profesor". ¡Esmérate! 😉',
              btnLink:'Armar mi avatar 🧸', btn:'Entendido 👍' }
      };
      var AVISOS = [
      AVISO_AVATAR,
      {
        /* MINHA SEMANA (26/10/2026): o calendário do professor */
        id: 'minha-semana-2026-10',
        desde: '2026-10-27', ate: '2026-12-02',   /* encerrado em 03/12/2026: a Minha semana saiu da home */
        link: { href: 'calendario.html' },
        pt: { selo:'Novidade',
              t:'Sua semana inteira num lugar só 📅',
              p1:'O Hub tem uma ferramenta nova, <b>Minha semana</b>: as suas aulas em ordem de dia e horário, os plantões, as aulas experimentais marcadas nas suas turmas, os aniversariantes e os feriados. No celular ela abre no dia de hoje.',
              p2:'Toque numa aula para ver os alunos e abrir a <b>Minha aula</b> já na turma certa. Se alguma turma sua não aparecer, o título dela no card precisa dizer o dia e a hora: avise a secretaria.',
              btnLink:'Abrir a Minha semana 📅', btn:'Entendi 👍' },
        en: { selo:'What’s new',
              t:'Your whole week in one place 📅',
              p1:'The Hub has a new tool, <b>My week</b>: your classes by day and time, tutoring shifts, trial classes booked in your groups, birthdays and holidays. On the phone it opens on today.',
              p2:'Tap a class to see the students and open <b>My class</b> on the right group. If a group of yours is missing, its title in the card must say the day and time: tell the front desk.',
              btnLink:'Open My week 📅', btn:'Got it 👍' },
        es: { selo:'Novedad',
              t:'Toda tu semana en un solo lugar 📅',
              p1:'El Hub tiene una herramienta nueva, <b>Mi semana</b>: tus clases por día y horario, las tutorías, las clases de prueba de tus grupos, los cumpleaños y los feriados. En el celular abre en el día de hoy.',
              p2:'Toca una clase para ver a los alumnos y abrir <b>Mi clase</b> en el grupo correcto. Si falta algún grupo, su título en el card debe decir el día y la hora: avisa a la secretaría.',
              btnLink:'Abrir Mi semana 📅', btn:'Entendido 👍' }
      },
      {
        /* A FREQUÊNCIA À TUTORIA (06/10/2026): a ferramenta nova, contada pelo Buddy */
        id: 'tutoria-frequencia-2026-10',
        desde: '2026-10-06', ate: '2026-12-15',
        link: { href: 'tutoria.html' },
        pt: { selo:'Novidade',
              t:'Agora dá para ver quem foi à tutoria 🙋',
              p1:'O Hub tem uma ferramenta nova, <b>Frequência à Tutoria</b>: os alunos seus que foram ao plantão de dúvidas nos últimos 14 dias, com o dia, o monitor e o que foi feito. É o espelho do Diário de Bordo, sem precisar abrir a planilha.',
              p2:'Eles também aparecem na prateleira <b>Em aula</b>, no card <b>Quem veio ao Centro de Estudos</b>, para você bater o olho.',
              btnLink:'Abrir a Frequência à Tutoria 🙋', btn:'Entendi 👍' },
        en: { selo:'What’s new',
              t:'Now you can see who came to tutoring 🙋',
              p1:'The Hub has a new tool, <b>Tutoring Attendance</b>: your students who came to the Learning Center in the last 14 days, with the day, the monitor and what was done. It mirrors the logbook, with no spreadsheet to open.',
              p2:'They also show up on the <b>In class</b> shelf, in the <b>Who came to Learning Center</b> card, for a quick look.',
              btnLink:'Open Tutoring Attendance 🙋', btn:'Got it 👍' },
        es: { selo:'Novedad',
              t:'Ya puedes ver quién fue a la tutoría 🙋',
              p1:'El Hub tiene una herramienta nueva, <b>Asistencia a la Tutoría</b>: tus alumnos que fueron a la tutoría en los últimos 14 días, con el día, el monitor y lo que se hizo. Es el espejo del Diario de a Bordo, sin abrir la planilla.',
              p2:'También aparecen en el estante <b>En clase</b>, en la tarjeta <b>Quién fue a la tutoría</b>, para verlo de un vistazo.',
              btnLink:'Abrir Asistencia a la Tutoría 🙋', btn:'Entendido 👍' }
      },
      {
        /* A CERIMÔNIA DE SELEÇÃO: a campanha de setembro, até 10/10/2026 */
        id: 'cerimonia-selecao-2026-09',
        desde: '2026-09-06', ate: '2026-10-10',
        link: { href: 'hogwarts.html' },
        pt: { selo:'Campanha',
              t:'A Cerimônia de Seleção vai até 10/10 🎩',
              p1:'O Chapéu Seletor está no Portal do Aluno e aqui no Hub: cada aluno responde às perguntas <b>uma vez só</b> e descobre a casa dele, e o portal passa a vestir as cores dela.',
              p2:'Você também pode fazer a sua. A casa aparece na faixa do topo do Hub, e os pontos das casas somam o que os alunos praticam no portal.',
              btnLink:'Fazer a minha Cerimônia 🎩', btn:'Entendi 👍' },
        en: { selo:'Campaign',
              t:'The Sorting Ceremony runs until October 10 🎩',
              p1:'The Sorting Hat is in the Student Portal and here in the Hub: each student answers the questions <b>only once</b> and finds out their house, and the portal starts wearing its colours.',
              p2:'You can do yours too. Your house shows on the Hub’s top banner, and house points add up what students practise in the portal.',
              btnLink:'Take my Sorting Ceremony 🎩', btn:'Got it 👍' },
        es: { selo:'Campaña',
              t:'La Ceremonia de Selección va hasta el 10/10 🎩',
              p1:'El Sombrero Seleccionador está en el Portal del Alumno y aquí en el Hub: cada alumno responde las preguntas <b>una sola vez</b> y descubre su casa, y el portal pasa a vestir sus colores.',
              p2:'Tú también puedes hacer la tuya. La casa aparece en la franja de arriba del Hub, y los puntos de las casas suman lo que los alumnos practican en el portal.',
              btnLink:'Hacer mi Ceremonia 🎩', btn:'Entendido 👍' }
      },
      {
        /* O ACESSO KIDS do Portal do Aluno: a chave de sala do plantão das crianças. Mesma ofuscação da senha
           das provas (a página é pública): atrito, não cofre. */
        id: 'acesso-kids-2026-09',
        desde: '2026-09-05', ate: '2026-12-15',
        senha: String.fromCharCode(75,73,68,83),
        pt: { selo:'Turmas Kids',
              t:'O Portal do Aluno tem um acesso para as turmas Kids 🧒',
              p1:'A criança das turmas infantis quase nunca sabe o RAF. Para ela ouvir os áudios e ver os vídeos do livro no computador da escola, entre no <b>Portal do Aluno</b> com o acesso abaixo, no lugar do RAF.',
              rot:'No lugar do RAF, digite',
              cuidado:'É uma chave de sala, sua: não passe para o aluno. Ela abre só os áudios, os vídeos e os aplicativos dos livros Kids, e nada do que for feito ali vira Fisk Dólar ou histórico.',
              btn:'Entendi 👍' },
        en: { selo:'Kids classes',
              t:'The Student Portal has a login for Kids classes 🧒',
              p1:'Young children hardly ever know their RAF. So they can listen to the book audio and watch the videos on the school computer, log in to the <b>Student Portal</b> with the access below, in place of the RAF.',
              rot:'In place of the RAF, type',
              cuidado:'It is a classroom key, yours: do not pass it on to students. It opens only the audio, videos and apps of the Kids books, and nothing done there earns Fisk Dollars or history.',
              btn:'Got it 👍' },
        es: { selo:'Grupos Kids',
              t:'El Portal del Alumno tiene un acceso para los grupos Kids 🧒',
              p1:'El niño de los grupos infantiles casi nunca sabe su RAF. Para que escuche los audios y vea los videos del libro en la computadora de la escuela, entra al <b>Portal del Alumno</b> con el acceso de abajo, en lugar del RAF.',
              rot:'En lugar del RAF, escribe',
              cuidado:'Es una llave de sala, tuya: no se la pases al alumno. Abre solo los audios, los videos y las aplicaciones de los libros Kids, y nada de lo que se haga ahí suma Fisk Dólares ni historial.',
              btn:'Entendido 👍' }
      },
      {
        /* SÓ PARA QUEM TEM ALUNO DE SIMULADO (pedido do Pedro, 29/09/2026): professor que só dá aula para
           criança não precisa saber disso. `publico:'met'` = tem aluno ativo de In Focus ou Fluency 2 no card
           (ver `publicoMet`). */
        id: 'fpa-e-simulados-2026-09',
        desde: '2026-09-29',
        ate: '2026-11-15',
        publico: 'met',
        link: { href: 'corretor-met.html' },
        pt: { selo:'Novidade',
              t:'As notas do Fisk Portas Abertas e dos simulados já chegam sozinhas ao aluno 🎓',
              p1:'Os alunos que já apresentaram no <b>Fisk Portas Abertas</b> agora veem a avaliação deles no <b>Portal do Aluno</b>: um card novo, uma cortina de parabéns e o <b>Evaluation Report</b> que você preencheu, em tela e em PDF. O aluno recebe só o relatório dele, nunca um link do Drive da escola.',
              p2:'E o simulado presencial corrigido pela <b>ferramenta do professor</b> (a foto da folha de respostas) segue sozinho para três lugares:',
              li1:'o <b>card</b>: a data e a nota entram nas colunas TEST do aluno, na hora;',
              li2:'o <b>Portal do Aluno</b>: o aluno vê a tabela SCORE completa e o que revisar;',
              li3:'a <b>tabela de acompanhamento</b> da secretaria, com o detalhamento das seções como anotação na célula.',
              cuidado:'Para o relatório do FPA aparecer, salve o PDF com <b>"Evaluation Report"</b> e o <b>nome completo do aluno</b> no título, como vocês já fazem. Ele chega ao portal no dia seguinte.',
              btnLink:'Abrir o corretor de simulados 📷', btn:'Entendi 👍' },
        en: { selo:'What\u2019s new',
              t:'Fisk Portas Abertas and mock test grades now reach students automatically 🎓',
              p1:'Students who have already presented at <b>Fisk Portas Abertas</b> can now see their evaluation in the <b>Student Portal</b>: a new card, a congratulations screen and the <b>Evaluation Report</b> you filled in, on screen and as a PDF. Each student gets only their own report, never a link to the school Drive.',
              p2:'And a mock test graded with the <b>teacher tool</b> (the photo of the answer sheet) now goes by itself to three places:',
              li1:'the <b>card</b>: the date and the grade go into the student\'s TEST columns right away;',
              li2:'the <b>Student Portal</b>: the student sees the full SCORE table and what to review;',
              li3:'the office\'s <b>tracking sheet</b>, with the section breakdown as a note on the cell.',
              cuidado:'For the FPA report to show up, save the PDF with <b>"Evaluation Report"</b> and the student\'s <b>full name</b> in the title, as you already do. It reaches the portal the next day.',
              btnLink:'Open the mock test grader 📷', btn:'Got it 👍' },
        es: { selo:'Novedad',
              t:'Las notas del Fisk Portas Abertas y de los simulacros ya llegan solas al alumno 🎓',
              p1:'Los alumnos que ya presentaron en el <b>Fisk Portas Abertas</b> ahora ven su evaluación en el <b>Portal del Alumno</b>: una tarjeta nueva, una pantalla de felicitación y el <b>Evaluation Report</b> que llenaste, en pantalla y en PDF. Cada alumno recibe solo su informe, nunca un enlace al Drive de la escuela.',
              p2:'Y el simulacro presencial corregido con la <b>herramienta del profesor</b> (la foto de la hoja de respuestas) va solo a tres lugares:',
              li1:'la <b>tarjeta (card)</b>: la fecha y la nota entran en las columnas TEST del alumno, al instante;',
              li2:'el <b>Portal del Alumno</b>: el alumno ve la tabla SCORE completa y qué repasar;',
              li3:'la <b>tabla de seguimiento</b> de la secretaría, con el detalle de las secciones como nota en la celda.',
              cuidado:'Para que aparezca el informe del FPA, guarda el PDF con <b>"Evaluation Report"</b> y el <b>nombre completo del alumno</b> en el título, como ya lo hacen. Llega al portal al día siguiente.',
              btnLink:'Abrir el corrector de simulacros 📷', btn:'Entendido 👍' },
      },
      {
        id: 'apps-da-fisk-2026-09',
        desde: '2026-09-10',
        ate: '2026-11-30',
        link: { href: 'apps.html' },
        pt: { selo:'Novidade',
              t:'Já dá para saber, na hora, qual app a sua turma precisa baixar 📱',
              p1:'O Hub tem uma área nova, <b>Aplicativos da Fisk</b>: os 34 aplicativos que a franqueadora publica nas lojas, com <b>qual deles serve a qual estágio</b> e o link para baixar no Android e no iPhone. A régua é a Circular 29/25 da Fundação — não é o que dá para deduzir pelo nome.',
              p2:'Ela existe para você orientar o aluno, e o mesmo card está em mais dois lugares:',
              li1:'no acesso <b>KIDS</b> do Portal do Aluno (que é seu, para o plantão das crianças): dentro de cada estágio, ao lado dos áudios e dos vídeos;',
              li2:'no <b>Portal do Aluno</b> de Teens Connect em diante, o espanhol incluído — ali o aluno vê só os apps do estágio dele.',
              cuidado:'Confira a plataforma antes de indicar: três Cyber Fun só existem para iPhone, e o Fisk Helper e o New Fisk Player só para Android. O card avisa quando falta.',
              p3:'O <b>Fisk Helper</b> e o <b>New Fisk Player</b> aparecem só para você: são de uso interno da escola e nunca chegam à tela do aluno.',
              btnLink:'Ver os aplicativos 📱', btn:'Entendi 👍' },
        en: { selo:'What\u2019s new',
              t:'Now you can tell, on the spot, which app your class needs 📱',
              p1:'The Hub has a new area, <b>Fisk apps</b>: the 34 apps the franchisor publishes in the stores, with <b>which one belongs to which level</b> and the link to download on Android and iPhone. The rule is the Foundation\u2019s Circular 29/25 — not what the name suggests.',
              p2:'It is there so you can guide your students, and the same card lives in two more places:',
              li1:'in the <b>KIDS</b> login of the Student Portal (which is yours, for the children\u2019s drop-in): inside each level, next to the audio and the videos;',
              li2:'in the <b>Student Portal</b> from Teens Connect on, Spanish included — there the student sees only the apps for their own level.',
              cuidado:'Check the platform before recommending: three Cyber Fun apps exist only for iPhone, and Fisk Helper and New Fisk Player only for Android. The card says so when one is missing.',
              p3:'<b>Fisk Helper</b> and <b>New Fisk Player</b> show up for you only: they are for school use and never reach a student\u2019s screen.',
              btnLink:'See the apps 📱', btn:'Got it 👍' },
        es: { selo:'Novedad',
              t:'Ya puedes saber, al instante, qué app necesita tu grupo 📱',
              p1:'El Hub tiene un área nueva, <b>Aplicaciones de Fisk</b>: las 34 aplicaciones que la franquicia publica en las tiendas, con <b>cuál sirve a cada nivel</b> y el enlace para descargar en Android y iPhone. La regla es la Circular 29/25 de la Fundación — no lo que sugiere el nombre.',
              p2:'Existe para que orientes al alumno, y la misma tarjeta está en dos lugares más:',
              li1:'en el acceso <b>KIDS</b> del Portal del Alumno (que es tuyo, para la tutoría de los niños): dentro de cada nivel, junto a los audios y los videos;',
              li2:'en el <b>Portal del Alumno</b> de Teens Connect en adelante, el español incluido — ahí el alumno ve solo las apps de su nivel.',
              cuidado:'Confirma la plataforma antes de indicar: tres Cyber Fun solo existen para iPhone, y Fisk Helper y New Fisk Player solo para Android. La tarjeta lo avisa.',
              p3:'El <b>Fisk Helper</b> y el <b>New Fisk Player</b> aparecen solo para ti: son de uso interno de la escuela y nunca llegan a la pantalla del alumno.',
              btnLink:'Ver las aplicaciones 📱', btn:'Entendido 👍' }
      },
      {
        id: 'provas-audio-2026-09',
        desde: '2026-09-05',
        ate: '2026-10-15',                       // AAAA-MM-DD, some sozinha depois
        /* ⚠️ A SENHA APARECE AQUI, e por isso ela não está escrita em texto no
           fonte: o Hub é servido pelo GitHub Pages e a página é pública, então
           `Ctrl+F ksif` acharia. O código abaixo é OFUSCAÇÃO, não segredo —
           quem ler o JavaScript com atenção monta a palavra em dez segundos. É
           o mesmo nível de proteção da própria trava (ver o comentário do
           `prova` no config.js do Portal do Aluno): atrito, não cofre. */
        senha: String.fromCharCode(107,115,105,102),
        pt: { selo:'Novidade',
              t:'Os áudios das provas agora estão no Portal do Aluno 🎧',
              p1:'Os áudios das provas auditivas saíram do computador da escola e estão no Portal do Aluno, em <b>Áudios do livro</b>, numa seção separada chamada <b>TESTS</b> (no espanhol, <b>TEST DE ESCUCHA</b>).',
              p2:'<b>Ela nasce trancada.</b> Para abrir, na hora da prova:',
              li1:'Abra a seção <b>TESTS</b>, no fim da lista de áudios.',
              li2:'Digite a senha abaixo no aparelho e toque em <b>Liberar</b>.',
              li3:'Os áudios ficam abertos por <b>1 hora</b> naquele aparelho.',
              rot:'A senha é',
              cuidado:'O campo esconde o que você digita, em bolinhas. A ideia é que você digite de frente para o teclado, sem ditar em voz alta — assim o aluno não ouve a prova antes.',
              p3:'Se a prova for no fone de cada aluno, digite a senha no aparelho de cada um. Ouvir esses áudios <b>não dá Fisk Dólares</b> e não fecha lição nenhuma.',
              btn:'Entendi 👍' },
        en: { selo:'What\u2019s new',
              t:'The test audio is now in the Student Portal 🎧',
              p1:'The listening test audio has moved off the school computer and into the Student Portal, under <b>Book audio</b>, in a separate section called <b>TESTS</b> (in Spanish, <b>TEST DE ESCUCHA</b>).',
              p2:'<b>It starts locked.</b> To open it at test time:',
              li1:'Open the <b>TESTS</b> section, at the end of the audio list.',
              li2:'Type the code below on the device and tap <b>Unlock</b>.',
              li3:'The audio stays open for <b>1 hour</b> on that device.',
              rot:'The code is',
              cuidado:'The field hides what you type, as dots. The idea is that you type facing the keyboard, without saying it out loud — so students do not hear the test beforehand.',
              p3:'If students take the test on their own headphones, type the code on each device. Listening to this audio <b>earns no Fisk Dollars</b> and does not complete any lesson.',
              btn:'Got it 👍' },
        es: { selo:'Novedad',
              t:'Los audios de las pruebas ya están en el Portal del Alumno 🎧',
              p1:'Los audios de las pruebas auditivas salieron de la computadora de la escuela y están en el Portal del Alumno, en <b>Audios del libro</b>, en una sección aparte llamada <b>TEST DE ESCUCHA</b> (en inglés, <b>TESTS</b>).',
              p2:'<b>Nace bloqueada.</b> Para abrirla, a la hora de la prueba:',
              li1:'Abre la sección <b>TEST DE ESCUCHA</b>, al final de la lista de audios.',
              li2:'Escribe la contraseña de abajo en el aparato y toca <b>Liberar</b>.',
              li3:'Los audios quedan abiertos por <b>1 hora</b> en ese aparato.',
              rot:'La contraseña es',
              cuidado:'El campo esconde lo que escribes, en puntos. La idea es que escribas de frente al teclado, sin decirla en voz alta — así el alumno no oye la prueba antes.',
              p3:'Si la prueba es con los auriculares de cada alumno, escribe la contraseña en cada aparato. Escuchar estos audios <b>no da Fisk Dólares</b> y no cierra ninguna lección.',
              btn:'Entendido 👍' }
      }
      ];

      function avisoVisto(id, nome){
        try { return localStorage.getItem('fisk_aviso_' + id + '_' + nome) === '1'; }
        catch(e) { return true; }                // sem localStorage: não insista
      }
      /* AS NOVIDADES VIRARAM RECADO DO BUDDY (Pedro, 06/10/2026): a lista acima não abre mais em cortina. Quem a
         desenha agora é a conversa do Buddy, na coluna da direita da home, com a caixinha "Li e estou ciente".
         O que o professor já tinha confirmado na cortina continua confirmado (a mesma chave do aparelho). */
      window._hubNoticias = { lista: AVISOS, visto: avisoVisto, publicoMet: publicoMet };
      /* a cortina do My Avatar (falha fechada, como a antiga): só com o avatar aberto para este professor */
      function cortinaDoAvatar(){
        try{
          var s = saved(); if (!s || !s.name || document.getElementById('av-mask')) return;
          var d = new Date(), hoje = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
          if (hoje < AVISO_AVATAR.desde || hoje > AVISO_AVATAR.ate || avisoVisto(AVISO_AVATAR.id, s.name)) return;
          avisoMostra(AVISO_AVATAR, s);
        }catch(e){ /* aviso nunca pode segurar o Hub */ }
      }
      function avisoNovidade(){
        return;   /* a cortina saiu; ver o comentário acima */
        try{
          var s = saved(); if (!s || !s.name) return;
          if (document.getElementById('av-mask')) return;   // já está na tela
          var d = new Date();
          var hoje = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
          /* A escolha virou assíncrona por causa do `publico`: saber se o professor tem aluno de simulado custa
             uma leitura das turmas dele. Enquanto ela não volta, nada aparece (falha fechada, como o resto). */
          (function escolhe(i){
            if (i >= AVISOS.length) return;
            var a = AVISOS[i];
            if (!a || !a.id || !/^\d{4}-\d{2}-\d{2}$/.test(a.ate) || hoje > a.ate || avisoVisto(a.id, s.name)) return escolhe(i + 1);
            if (a.publico === 'met') return publicoMet(s, function(ok){ if (ok) avisoMostra(a, s); else escolhe(i + 1); });
            avisoMostra(a, s);
          })(0);
        }catch(e){ /* aviso nunca pode segurar o Hub */ }
      }

      /* O professor tem aluno que faz simulado do MET? Aluno ATIVO de In Focus ou Fluency 2 no card, nas escolas
         dele (a mesma leitura `panoramaProf` do painel da home). Guardado por um dia no aparelho; leitura que falhou
         em todas as escolas não é guardada, para tentar de novo na próxima entrada. A direção sempre vê. */
      function publicoMet(s, cb){
        try{
          if (s.master) return cb(true);
          var k = 'fisk_pub_met_' + s.name;
          try { var c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < 86400000) return cb(!!c.v); } catch(e){}
          var escolas = String(s.escolas || s.escola || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean);
          var tem = false, ok = 0;
          (function prox(i){
            if (tem || i >= escolas.length){
              if (tem || ok) { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: tem })); } catch(e){} }
              return cb(tem);
            }
            panorama(escolas[i], s.name)
              .then(function(j){ ok++; (j.alunos || []).forEach(function(a){ if (a && !a.saiu && /focus|fluency\s*2/i.test(String(a.book || ''))) tem = true; }); })
              .catch(function(){})
              .then(function(){ prox(i + 1); });
          })(0);
        }catch(e){ cb(false); }
      }

      function avisoMostra(AVISO, s){
        try{

          var st = document.createElement('style');
          st.textContent =
            '#av-mask{position:fixed;inset:0;z-index:9995;background:rgba(15,12,12,.62);display:flex;' +
            'align-items:center;justify-content:center;padding:1rem}' +
            '#av-card{background:var(--white,#fff);color:var(--black,#161414);border-radius:18px;' +
            'border-top:6px solid var(--ui,#2b4d70);max-width:34rem;width:100%;max-height:88vh;overflow:auto;' +
            'padding:1.5rem 1.6rem 1.3rem;box-shadow:0 20px 50px rgba(0,0,0,.35)}' +
            '#av-card .av-selo{display:inline-block;background:var(--ui-soft,#e9eff5);color:var(--ui-ink,#1d3349);' +
            'font-weight:800;font-size:.74rem;letter-spacing:.04em;text-transform:uppercase;' +
            'padding:.3rem .7rem;border-radius:999px}' +
            '#av-card h2{font-family:var(--font-heading);font-size:1.25rem;line-height:1.3;margin:.6rem 0 .5rem}' +
            '#av-card p{font-size:.95rem;line-height:1.55;margin:0 0 .7rem;color:var(--black,#161414)}' +
            '#av-card ol{margin:.2rem 0 .9rem 1.1rem;padding:0;font-size:.95rem;line-height:1.6}' +
            '#av-card li{margin-bottom:.3rem}' +
            '.av-senha{background:var(--ui-soft,#e9eff5);border:1.5px dashed var(--ui-bd,#9db6cb);border-radius:14px;' +
            'padding:.9rem 1rem;text-align:center;margin:.2rem 0 1rem}' +
            '.av-senha .rot{font-size:.76rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;' +
            'color:var(--ui-ink,#1d3349);display:block;margin-bottom:.25rem}' +
            '.av-senha .val{font-family:var(--font-heading);font-size:2rem;font-weight:800;letter-spacing:.35em;' +
            'color:var(--ui,#2b4d70);display:block;padding-left:.35em}' +
            '.av-cuidado{background:#fdf3e3;border-left:4px solid var(--gold,#c9922e);border-radius:10px;' +
            'padding:.7rem .9rem;font-size:.9rem;line-height:1.5;margin:0 0 1rem}' +
            '#av-ok,.av-ir{background:var(--ui,#2b4d70);color:#fff;border:none;border-radius:12px;width:100%;' +
            'padding:.8rem 1rem;font:inherit;font-weight:800;font-size:1rem;cursor:pointer;' +
            'display:block;text-align:center;text-decoration:none;box-sizing:border-box}' +
            '#av-ok.secund{background:transparent;color:var(--ui,#2b4d70);border:1.5px solid var(--ui-bd,#9db6cb);margin-top:.5rem}' +
            'body.theme-dark #av-card{background:#211e1e;color:#f2efef}' +
            'body.theme-dark #av-card p,body.theme-dark #av-card li{color:#f2efef}' +
            'body.theme-dark #av-ok.secund{color:#f2efef}' +
            'body.theme-dark .av-cuidado{background:#3a2f14;color:#f5d78e}';
          document.head.appendChild(st);

          var tx = AVISO[(typeof _lang !== 'undefined' && AVISO[_lang]) ? _lang : 'pt'];
          var mask = document.createElement('div');
          mask.id = 'av-mask';
          /* só escreve o que o aviso trouxer: senha, lista e cuidado são
             opcionais, e um aviso sem eles não pode desenhar caixa vazia */
          var lista = (tx.li1 || tx.li2 || tx.li3)
            ? '<ol>' + [tx.li1, tx.li2, tx.li3].filter(Boolean).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ol>'
            : '';
          mask.innerHTML =
            '<div id="av-card" role="dialog" aria-modal="true" aria-labelledby="av-t">' +
              '<span class="av-selo">' + tx.selo + '</span>' +
              '<h2 id="av-t">' + tx.t + '</h2>' +
              '<p>' + tx.p1 + '</p>' +
              (tx.p2 ? '<p>' + tx.p2 + '</p>' : '') +
              lista +
              (AVISO.senha ? '<div class="av-senha"><span class="rot">' + tx.rot + '</span>' +
                '<span class="val">' + AVISO.senha + '</span></div>' : '') +
              (tx.cuidado ? '<div class="av-cuidado">' + tx.cuidado + '</div>' : '') +
              (tx.p3 ? '<p>' + tx.p3 + '</p>' : '') +
              (AVISO.link ? '<a class="av-ir" id="av-ir" href="' + AVISO.link.href + '">' + (tx.btnLink || tx.btn) + '</a>' : '') +
              '<button id="av-ok" type="button" class="' + (AVISO.link ? 'secund' : '') + '">' + tx.btn + '</button>' +
            '</div>';
          document.body.appendChild(mask);
          document.body.style.overflow = 'hidden';

          function fechar(){
            try { localStorage.setItem('fisk_aviso_' + AVISO.id + '_' + s.name, '1'); } catch(e) {}
            mask.remove();
            document.body.style.overflow = '';
          }
          document.getElementById('av-ok').addEventListener('click', fechar);
          /* quem clica em "ver" também deu ciência: ele vai PARA a novidade, e
             receber a mesma cortina ao voltar seria castigo por ter obedecido */
          var ir = document.getElementById('av-ir');
          if (ir) ir.addEventListener('click', function(){
            try { localStorage.setItem('fisk_aviso_' + AVISO.id + '_' + s.name, '1'); } catch(e) {}
          });
          /* fecha no Esc e no clique fora, e AMBOS marcam ciência: o professor
             que fechou já viu o aviso, e insistir na terceira aula seguinte é
             barulho. Para reapresentar a todos, troque o `id`. */
          mask.addEventListener('click', function(e){ if (e.target === mask) fechar(); });
          document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && document.getElementById('av-mask')) fechar(); });
        }catch(e){ /* aviso nunca pode segurar o Hub */ }
      }

      /* Este é o portal do PROFESSOR: a lista mostra só quem dá aula.
         A secretaria tem o portal dela (secretaria.html), e misturar as duas
         equipes numa lista só fazia cada um procurar o próprio nome no meio
         do time inteiro da escola. Cargo em branco é professor — os primeiros
         dezoito cadastros vieram antes de a coluna Cargo existir. A direção
         continua na lista porque também usa as ferramentas do Hub. */
      function ehProfessor(p){
        var c = String((p && p.cargo) || '')
          .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
        return c.indexOf('secretar') !== 0;
      }
      function loadProfs(){
        sel.innerHTML = '<option value="" disabled selected>' + tr('pg-loading') + '</option>';
        sel.disabled = true; sel.classList.add('carregando'); $('pgCarrega').hidden = false;
        var pronto = function(){ sel.disabled = false; sel.classList.remove('carregando'); $('pgCarrega').hidden = true; };
        fiskFetch(EP + '?action=profList').then(function(res){
          try { if (res && res.profs) localStorage.setItem('fisk_profs_nomes', JSON.stringify(res.profs.map(function(p){ return { name: p.name, escolas: p.escolas, cargo: p.cargo, registered: p.registered }; }))); } catch (e) {}
          return res;
        }).catch(function(e){
          /* sem internet: a lista guardada, só com quem tem cofre neste computador (os outros não teriam como entrar) */
          var g = null; try { g = JSON.parse(localStorage.getItem('fisk_profs_nomes') || 'null'); } catch (x) {}
          var com = (g || []).filter(function(p){ return typeof fiskCofreTem === 'function' && fiskCofreTem(p.name); });
          if (!com.length) throw e;
          msg.textContent = '📴 Sem internet: aparecem só os professores que já entraram neste computador.';
          return { profs: com };
        }).then(function(res){
          pronto();
          var ps = ((res && res.profs) || []).filter(ehProfessor);
          ps.sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'pt-BR'); });
          sel.innerHTML = '<option value="" disabled selected>' + tr('pg-name-ph') + '</option>' +
            ps.map(function(p){
              var nm = String(p.name).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
              var esc = String(p.escolas || '').replace(/,/g, ' + ');
              return '<option value="' + nm + '">' + nm + (esc ? ' · ' + esc : '') + (p.registered ? '  ✓' : '') + '</option>';
            }).join('');
          /* o Face ID (29/11/2026): quem ligou neste aparelho já vem escolhido, com o botão */
          try { var pk = window.FiskPasskey && FiskPasskey.guardada('prof'); if (pk && pk.sujeito) Array.prototype.forEach.call(sel.options, function(o){ if (o.value && o.value.toUpperCase() === String(pk.sujeito).toUpperCase()) sel.value = o.value; }); } catch (e) {}
          pkPinta();
        }).catch(function(){
          /* o servidor acordando devagar deixava a lista vazia e calada (auditoria de 26/10/2026): agora diz e oferece de novo */
          pronto(); sel.innerHTML = '<option value="" disabled selected></option>';
          msg.innerHTML = '⚠️ Não consegui carregar a lista de professores. <button type="button" id="pgDeNovo" style="font-weight:800;border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer">Tentar de novo</button>';
          var b = $('pgDeNovo'); if (b) b.onclick = function(){ msg.textContent = ''; loadProfs(); };
        });
      }

      // Só login: o cadastro/senha agora é feito e entregue pela direção.
      function setMode(m){
        mode = 'login';
        sub.textContent = tr('pg-tab-login');
        $('pgPass').setAttribute('autocomplete', 'current-password');
        msg.textContent = '';
      }

      function post(body){
        return fiskFetch(EP, body);
      }
      /* o pedido profHome, guardando no aparelho o que as outras páginas reaproveitam (buddyInfo, aniversariantes, calendário) */
      window.fiskProfHomePede = function(token, post){
        var p = post({ action:'profHome', token: token }).then(function(r){
          if (!r || r.ok !== true || !r.perfil) return null;   /* rota desconhecida ou resposta estranha: chamadas antigas */
          try {
            if (r.buddy && typeof fiskBuddyInfoGuarda === 'function') fiskBuddyInfoGuarda(r.buddy);
            if (r.aniversariantes && r.aniversariantes.ok) fiskCacheGuarda(FISK_ANIV_LISTA_CHAVE, r.aniversariantes.aniversariantes || []);
            if (r.cal && r.cal.ok && Array.isArray(r.cal.itens)) {
              var ano = String(new Date().getFullYear());   /* só o ano corrente: a Minha semana pede o seguinte à parte */
              fiskCacheGuarda('hub:cal:pedag:' + ano, r.cal.itens.filter(function(it){ return String(it.inicio || '').indexOf(ano) === 0; }));
            }
          } catch (e) {}
          return r;
        }).catch(function(){ return null; });
        p.quando = Date.now();
        return p;
      };

      /* ══ ENTRAR COM FACE ID / DIGITAL (Pedro, 29/11/2026, mock-up D) ══
         O botão aparece quando ESTE aparelho já tem a chave da pessoa escolhida no menu (FiskPasskey.guardada('prof'),
         do portal: assets/passkey-cliente.js). A Vercel confere a assinatura e o backend devolve a mesma sessão do
         profLogin. O convite para ligar vem depois de entrar com a senha, só para a direção até janeiro, e pergunta se o
         aparelho é da pessoa: no computador da escola, que é de todos, a chave entraria como ela. */
      function pkNome(){ var n = FiskPasskey.nome(); return n === 'digital' ? tr('pk-dig') : n; }
      function pkN(v){ return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase(); }
      function pkPinta(){
        var w = $('pgPkWrap'); if (!w) return;
        var g = window.FiskPasskey && FiskPasskey.guardada('prof');
        if (!g || mode === 'register' || pkN(g.sujeito) !== pkN(sel.value)) { w.hidden = true; return; }
        FiskPasskey.disponivel().then(function(tem){
          if (!tem) { w.hidden = true; return; }
          $('pgPkTxt').textContent = tr('pk-entrar') + ' ' + tr('pk-com') + ' ' + pkNome();
          $('pgPkOu').textContent = tr('pk-ou');
          w.hidden = false;
        });
      }
      function pkEntrar(){
        var g = FiskPasskey.guardada('prof'), b = $('pgPk'); if (!g || b.disabled) return;
        b.disabled = true; msg.textContent = '';
        FiskPasskey.entrar('prof', g).then(function(r){
          b.disabled = false;
          if (r.ok && r.sessao && r.sessao.prof) { try { localStorage.removeItem('fisk_cofre_k'); } catch (e) {} enter(r.sessao.prof); return; }
          if (!r.cancelado) msg.textContent = r.error || tr('pk-erro');
          pkPinta();   /* chave revogada: o botão some */
        }).catch(function(){ b.disabled = false; msg.textContent = tr('pk-erro'); });
      }
      function pkConvite(prof, nome, forca){
        try {
          if (!window.FiskPasskey || !prof || !(FISK_NOVIDADES_TODOS || prof.master)) return;
          var g = FiskPasskey.guardada('prof'), nao = 'fisk_pk_nao_prof_' + pkN(nome);
          if (g && pkN(g.sujeito) === pkN(nome) && !forca) return;
          /* o "Agora não" vale só ATÉ FECHAR o Hub (Pedro, 30/11/2026: "convidado sempre, mesmo que a pessoa tenha clicado em
             agora não sem querer"): fica no sessionStorage, e a recusa antiga, guardada para sempre, é esquecida */
          try { localStorage.removeItem(nao); } catch (e) {}
          if (!forca) { try { if (sessionStorage.getItem(nao)) return; } catch (e) {} }
          FiskPasskey.disponivel().then(function(tem){
            if (!tem) return;
            setTimeout(function(){
              if (document.querySelector('.pk-veu')) return;
              var v = document.createElement('div'); v.className = 'pk-veu';
              v.innerHTML = '<div class="pk-folha" role="dialog" aria-modal="true"><div class="pk-ic" aria-hidden="true">🙂</div><h3></h3><p class="pk-p"></p>' +
                '<button type="button" class="pk-ligar"></button><button type="button" class="pk-nao"></button><p class="pk-msg" role="status"></p></div>';
              v.querySelector('h3').textContent = tr('pk-conv-t').replace('{x}', pkNome());
              v.querySelector('.pk-p').textContent = tr('pk-conv-p');
              v.querySelector('.pk-ligar').textContent = tr('pk-meu');
              v.querySelector('.pk-nao').textContent = tr('pk-agora-nao');
              document.body.appendChild(v);
              v.querySelector('.pk-nao').onclick = function(){ try { sessionStorage.setItem(nao, String(Date.now())); } catch (e) {} v.remove(); };
              v.querySelector('.pk-ligar').onclick = function(ev){
                var b = ev.currentTarget; b.disabled = true;
                FiskPasskey.ligar('prof', { token: prof.token }).then(function(r){
                  b.disabled = false;
                  if (r.ok) { v.querySelector('h3').textContent = tr('pk-pronto').replace('{x}', pkNome()); v.querySelector('.pk-p').hidden = true; b.hidden = true; v.querySelector('.pk-nao').textContent = 'OK'; v.querySelector('.pk-nao').onclick = function(){ v.remove(); }; return; }
                  if (!r.cancelado) v.querySelector('.pk-msg').textContent = r.error || tr('pk-erro');
                }).catch(function(){ b.disabled = false; v.querySelector('.pk-msg').textContent = tr('pk-erro'); });
              };
            }, 1500);
          });
        } catch (e) {}
      }
      /* O ATALHO NO MENU DO NOME (30/11/2026): o convite some depois de um "Agora não", e o Pedro ficou sem como ligar o Face ID
         no celular. Para a direção, o menu tem sempre "Ligar o Face ID neste aparelho" (ou a digital, no Android), que abre o
         mesmo convite, sem esperar e sem olhar o "Agora não". */
      function pkMenu(prof, nome){
        try {
          if (!window.FiskPasskey || !prof || !(FISK_NOVIDADES_TODOS || prof.master)) return;
          FiskPasskey.disponivel().then(function(tem){
            var m = document.querySelector('.fisk-user-menu'); if (!tem || !m || m.querySelector('.fu-pk')) return;
            var g = FiskPasskey.guardada('prof'), ja = g && pkN(g.sujeito) === pkN(nome);
            var b = document.createElement('button'); b.type = 'button'; b.className = 'fu-item fu-pk';
            b.textContent = '🙂 ' + (ja ? tr('pk-menu-de-novo') : tr('pk-menu')).replace('{x}', pkNome());
            b.addEventListener('click', function(){ var w = document.querySelector('.fisk-user'); if (w) w.classList.remove('is-open'); pkConvite(prof, nome, true); });
            var sep = m.querySelector('.fu-sep'); m.insertBefore(b, sep || null);
          });
        } catch (e) {}
      }
      if ($('pgPk')) $('pgPk').addEventListener('click', pkEntrar);
      sel.addEventListener('change', pkPinta);
      setTimeout(pkPinta, 0);

      function submit(){
        if (sub.disabled) return;   /* o Enter na senha mandava um segundo login, e cada login troca o token */
        var name = sel.value, pass = $('pgPass').value;
        if (!name){ msg.textContent = tr('pg-pick-name'); return; }
        if (!pass){ msg.textContent = tr('pg-need-pass'); return; }
        var p;
        if (mode === 'register'){
          if (pass.length < 4){ msg.textContent = tr('pg-short'); return; }
          if (pass !== $('pgPass2').value){ msg.textContent = tr('pg-nomatch'); return; }
          p = post({ action:'profRegister', name:name, password:pass, fullName:$('pgFull').value });
        } else {
          p = post({ action:'profLogin', name:name, password:pass });
        }
        sub.disabled = true; msg.textContent = tr('pg-wait');
        try { localStorage.removeItem('fisk_cofre_k'); } catch (e) {}   /* a chave aberta de quem estava antes nunca fica para o próximo */
        p.then(function(res){
          sub.disabled = false;
          if (res && res.ok){
            msg.textContent = '';
            /* token de sessão SSO: viaja junto do perfil para as ferramentas
               em outros domínios (ex.: Conversation Maker) via #proftok= */
            if (res.token && res.prof) res.prof.token = res.token;
            /* o COFRE (fiskCofreCria, no kit): a senha tranca a sessão e as aulas guardadas, para entrar sem internet.
               Até janeiro só a direção (o mesmo portão das novidades) */
            if (typeof fiskCofreCria === 'function' && (FISK_NOVIDADES_TODOS || (res.prof && res.prof.master))) fiskCofreCria(name, pass, res.prof);
            enter(res.prof);
            if (mode !== 'register') pkConvite(res.prof, name);   /* "entrar com o Face ID da próxima vez?" */
            setTimeout(function(){ pkMenu(res.prof, name); }, 300);
          }
          else { msg.textContent = (res && res.error) || tr('pg-err'); }
        }).catch(function(){
          /* SEM INTERNET: quem tem cofre neste computador entra com a senha de sempre, conferida no próprio cofre */
          if (mode !== 'register' && typeof fiskCofreTem === 'function' && fiskCofreTem(name)) {
            msg.textContent = 'Sem internet: conferindo a senha neste computador…';
            return fiskCofreEntra(name, pass).then(function(prof){
              sub.disabled = false;
              if (!prof) { msg.textContent = 'Sem internet, e a senha não confere com a guardada neste computador.'; return; }
              msg.textContent = '';
              enter(prof);
              var av = document.createElement('div'); av.className = 'fk-offline-aviso';
              av.textContent = '📴 Sem internet: você entrou com a senha guardada neste computador. As aulas que você deixou offline abrem na Minha aula; os cliques sobem quando a internet voltar.';
              av.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;max-width:92vw;background:#0f172a;color:#fff;font-weight:800;padding:.7rem 1.1rem;border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.35)';
              document.body.appendChild(av); setTimeout(function(){ av.remove(); }, 9000);
            });
          }
          sub.disabled = false; msg.textContent = tr('pg-err');
        });
      }

      sub.addEventListener('click', submit);
      $('pgPass').addEventListener('keydown', function(e){ if (e.key === 'Enter') submit(); });
      $('pgPass2').addEventListener('keydown', function(e){ if (e.key === 'Enter') submit(); });
      /* o seletor de idioma da tela de login saiu em 23/09/2026; sem o
         elemento, este ouvinte estourava e levava junto as linhas de baixo */
      $('profLogout').addEventListener('click', function(){
        var era = saved();
        /* com marca por enviar, a home também pergunta (28/12/2026) */
        if (typeof fiskMarcasPendentes === 'function' && fiskMarcasPendentes() && !window.confirm(fiskPerguntaDeSaida())) return;
        /* sessão E o que o Hub guardou sobre os alunos neste aparelho (M12); a fila de marcas pendentes fica */
        if (typeof fiskLimparAoSair === 'function') fiskLimparAoSair();
        else { try{ localStorage.removeItem('fisk_prof'); localStorage.removeItem('fisk_actas'); localStorage.removeItem('fisk_minidash'); localStorage.removeItem('fisk_cofre_k'); }catch(e){} }
        try{ if (window.fiskLigaLogo) window.fiskLigaLogo(); }catch(e){}
        // saindo de uma visita da direção: volta para o Painel da Direção
        if (era && era.viewingAs){ location.href = 'https://portalfisk.com.br/diretor.html'; return; }
        location.reload();
      });

      /* A TROCA DE PERFIL (27/10/2026): o Portal da Secretaria abre o Hub com #perfiltok=<sessão nova de professor>,
         emitida pelo perfilTroca a partir da sessão de secretaria da mesma pessoa. É uma sessão normal (não visita). */
      var mPerf = location.hash.match(/#perfiltok=([^&]+)/);
      if (mPerf){
        var tokP = decodeURIComponent(mPerf[1]);
        history.replaceState(null, '', location.pathname + location.search);
        msg.textContent = tr('pg-wait');
        post({ action:'profCheck', token: tokP }).then(function(res){
          if (res && res.ok && res.prof){
            try{ localStorage.removeItem('fisk_actas'); localStorage.removeItem('fisk_minidash'); }catch(e){}
            res.prof.token = tokP; enter(res.prof);
          } else { loadProfs(); setMode('login'); setPlaceholders(); msg.textContent = (res && res.error) || tr('pg-err'); }
        }).catch(function(){ loadProfs(); setMode('login'); setPlaceholders(); msg.textContent = tr('pg-err'); });
        return;
      }

      /* "Ver como professor": #proftok=<token> de VISITA, emitido pelo Painel da
         Direção (dirImpersonate, exige token de diretor). Validado no servidor
         (profCheck) — a URL sozinha não abre nada. Não usa nem altera a senha
         do professor, e a sessão dele nos aparelhos continua valendo. */
      var mVis = location.hash.match(/#proftok=([^&]+)/);
      if (mVis){
        var tokVis = decodeURIComponent(mVis[1]);
        history.replaceState(null, '', location.pathname + location.search);
        msg.textContent = tr('pg-wait');
        post({ action:'profCheck', token: tokVis }).then(function(res){
          if (res && res.ok && res.prof){
            res.prof.token = tokVis;
            res.prof.viewingAs = true;   // barra mostra "vendo como" + "Sair da visão"
            enter(res.prof);
          } else {
            loadProfs(); setMode('login'); setPlaceholders();
            msg.textContent = (res && res.error) || tr('pg-err');
          }
        }).catch(function(){
          loadProfs(); setMode('login'); setPlaceholders();
          msg.textContent = tr('pg-err');
        });
        return;
      }

      /* acesso master da direção: #dirtok=<token> emitido pelo Painel da Direção.
         O token é validado no servidor (dirCheck) — nada de bypass por URL solta. */
      var mDir = location.hash.match(/#dirtok=([^&]+)/);
      if (mDir){
        history.replaceState(null, '', location.pathname + location.search);
        msg.textContent = tr('pg-wait');
        post({ action:'dirCheck', token: decodeURIComponent(mDir[1]) }).then(function(res){
          if (res && res.ok && res.director){
            res.director.master = true;
            /* o dirtok também vale como token SSO nas ferramentas externas
               (profCheck aceita token de diretor) — sem ele o Conversation
               Maker pediria login mesmo com o master logado */
            res.director.token = decodeURIComponent(mDir[1]);
            enter(res.director);
          }
          else {
            loadProfs(); setMode('login'); setPlaceholders();
            msg.textContent = (res && res.error) || tr('pg-err');
          }
        }).catch(function(){
          loadProfs(); setMode('login'); setPlaceholders();
          msg.textContent = tr('pg-err');
        });
        return;
      }

      var s = saved();
      if (s){
        fillBar(s); if (s.master) setupActAs(); updateToolLinks();  // já logado (prof-in veio do pre-paint)
        registrarHome();
        /* A SESSÃO GUARDADA AINDA VALE? (auditoria de 26/10/2026) A home só olhava se o fisk_prof existia. Com o token
           vencido (o login em outro aparelho troca o token), a ferramenta dizia "Sessão expirada, entre de novo", o link
           trazia de volta para cá, a home abria normal e a ferramenta falhava outra vez, sem saída. Agora a home pergunta
           ao servidor por trás; só a recusa EXPLÍCITA da sessão desloga (erro de rede não tira ninguém). */
        if (s.token && !s.master && !s.viewingAs) {
          /* A ROTA DE ABERTURA ÚNICA (auditoria de 30/10/2026, A4): um pedido `profHome` traz o perfil (o que o profCheck
             devolve), os avisos, os informes, os aniversariantes, o buddyInfo e o calendário, cada seção exatamente como a
             rota isolada devolve. O mural, o atalho do Buddy e a bolinha do kit (window.__fiskProfHome) esperam por ele em
             vez de pedir de novo. Sem `ok` ou com rota desconhecida (o backend pode subir depois do Hub), vira null e cada
             um volta às chamadas antigas. */
          window.__fiskProfHome = fiskProfHomePede(s.token, post);
          window.__fiskProfHome.then(function(r){
            return (r && r.perfil) ? r.perfil : post({ action:'profCheck', token: s.token });
          }).then(function(res){
            if (res && res.ok === false && /sess[ãa]o/i.test(String(res.error || ''))) {
              if (typeof fiskSessaoCai === 'function') fiskSessaoCai();
              else { try { localStorage.removeItem('fisk_prof'); localStorage.removeItem('fisk_actas'); localStorage.removeItem('fisk_cofre_k'); sessionStorage.setItem('fisk_sessao_caiu', '1'); } catch (e) {} }
              location.reload();
            }
          }).catch(function(){});
        }
        // quem já estava logado não passa pelo enter(): o menu é montado aqui
        // (com `onIdioma`, como no enter: o idioma voltou ao menu em 09/10/2026)
        if (typeof fiskInitUserMenu === 'function') {
          fiskInitUserMenu({
            onIdioma: trocaIdioma,
            onSair: function(){ $('profLogout').click(); }
          });
        }
        /* O CONVITE DO FACE ID TAMBÉM PARA QUEM JÁ ESTAVA LOGADO (30/11/2026: o Pedro abriu no celular e nada pediu o Face ID).
           O convite só aparecia logo depois de entrar com a senha; quem já tinha a sessão no aparelho nunca o via. Agora a
           home também convida, com as mesmas regras: direção, aparelho com Face ID ou digital, ainda sem a chave guardada
           e sem um "Agora não" antes. */
        try { if (s && s.token && s.name) { pkConvite(s, s.name); pkMenu(s, s.name); } } catch (e) {}
      }
      else {
        loadProfs(); setMode('login'); setPlaceholders();
        try { if (sessionStorage.getItem('fisk_sessao_caiu')) { sessionStorage.removeItem('fisk_sessao_caiu'); msg.textContent = 'Sua sessão expirou (talvez você tenha entrado em outro aparelho). Entre de novo.'; } } catch (e) {}
      }
    })();

    /* O MINI-DASH DO PROFESSOR (resumo das turmas e busca de aluno no topo da home) estava DESLIGADO desde 19/09/2026
       (home só com as ferramentas) e saiu do código em 31/10/2026 (auditoria de 30/10, B8); o git guarda (commit 7a9ef94). */

/* ═══ bloco 3 ═══ */
  /* ══ O BUDDY DO PROFESSOR (06/10/2026) ════════════════════════════════════
     O mesmo Buddy do Portal do Aluno, agora auxiliar do professor. A coluna tem
     duas partes, e é de propósito que sejam duas:

     · A CONVERSA: os informes da direção e da secretaria (rota `informesLer`)
       e as novidades do Hub (a lista `AVISOS`, que antes abria em cortina).
       Cada recado tem a caixinha "Li e estou ciente", um por um; a ciência vai
       para o servidor (`informeCiente`), e quem publicou vê quem marcou.
     · QUEM VEIO À TUTORIA: os alunos do professor nas últimas 2 semanas
       (`avisosLer`), cada um com o seu "Vi". Fica fora da conversa porque é
       muita linha pequena, e afogaria o recado que precisa de ciência.

     Os três pontinhos têm o tempo do Buddy do aluno (ver `digitando` no
     radar.js do portal). Nos três idiomas do Hub. Falha de rede deixa a coluna
     como estava, calada: recado nunca pode segurar a home. */
  (function buddyDoProfessor(){
    var $$ = function(id){ return document.getElementById(id); };
    var cx = $$('avisos'), chat = $$('bdChat'), sino = $$('avSino'), sinoN = $$('avSinoN'), fundo = $$('avFundo');
    var ttCard = $$('ttCard'), ttLista = $$('ttLista'), ttN = $$('ttN');
    var anCard = $$('anCard'), anLista = $$('anLista'), anN = $$('anN'), aniv = [];
    var ntCard = $$('ntCard'), ntLista = $$('ntLista'), ntN = $$('ntN');
    if (!cx || !chat || typeof FISK_HUB_EP === 'undefined') return;
    var CALMO = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    var TX = {
      pt: { sub:'da direção e da secretaria',
            oi1:'Oi, {n}! Eu sou o Buddy 🐻',
            oi2:'Sou o seu auxiliar aqui no Hub. É por mim que chegam os recados da direção e da secretaria, e eu também conto quando tiver novidade nas ferramentas.',
            oi3:'Cada recado tem uma caixinha: marque quando tiver lido. E os alunos seus que forem à tutoria aparecem logo aqui embaixo.',
            ola:'Oi, {n}.', novo1:'Tem 1 recado novo para você.', novoN:'Tem {q} recados novos para você.',
            nada:'Nenhuma novidade sem ler.',
            ntSub:'os três mais recentes', ntTodos:'Ver todos os informes →', ntVazio:'Nenhum informe por enquanto.', ntNovo:'novo', sino:'Abrir a Central de Informes',
            antigos:'Ver os {q} já lidos', antigo1:'Ver o recado já lido', esconder:'Esconder os já lidos',
            ciente:'Li e estou ciente', urg:'Informe urgente', tDir:'Direção', tSec:'Secretaria', tNov:'Novidade', tEsc:'Da escola', nome:'Central de Informes', tAniv:'Aniversário', anTit:'🎂 Aniversariantes da semana', anSub:'de segunda a domingo', anVazio:'Nenhum aluno seu faz aniversário nesta semana.', anRec:'🎂 Aniversariantes desta semana', anHoje:'é hoje!', anProx:'Semana que vem', anProxVazio:'Ninguém na semana que vem.',
            ttTit:'🙋 Quem veio ao Centro de Estudos', ttSub:'nas últimas 2 semanas', ttVazio:'Nenhum aluno seu por enquanto.',
            ttLink:'Ver a frequência completa →', vi:'Vi', veio:' foi à tutoria',
            falar:'Ver a Central de Informes', saiu:'As novidades saíram da tela. Para ver de novo, clique no seu nome, lá em cima, e em "Ver as novidades".' },
      en: { sub:'from the direction and the office',
            oi1:'Hi, {n}! I’m Buddy 🐻',
            oi2:'I’m your assistant here in the Hub. Notices from the direction and the office reach you through me, and I’ll also tell you when a tool has something new.',
            oi3:'Each notice has a box: tick it once you’ve read it. And your students who come to tutoring show up right below.',
            ola:'Hi, {n}.', novo1:'You have 1 new notice.', novoN:'You have {q} new notices.',
            nada:'Nothing new to read.',
            ntSub:'the three most recent', ntTodos:'See all notices →', ntVazio:'No notices yet.', ntNovo:'new', sino:'Open the Notice Board',
            antigos:'See the {q} already read', antigo1:'See the notice already read', esconder:'Hide the ones already read',
            ciente:'Read and acknowledged', urg:'Urgent notice', tDir:'Direction', tSec:'Office', tNov:'What’s new', tEsc:'From the school', nome:'Notice Center', tAniv:'Birthday', anTit:'🎂 Birthdays this week', anSub:'Monday to Sunday', anVazio:'None of your students has a birthday this week.', anRec:'🎂 Birthdays this week', anHoje:'today!', anProx:'Next week', anProxVazio:'No one next week.',
            ttTit:'🙋 Who came to Learning Center', ttSub:'in the last 2 weeks', ttVazio:'None of your students so far.',
            ttLink:'See the full attendance →', vi:'Seen', veio:' foi à tutoria',
            falar:'Open the Notice Center', saiu:'The news panel left the screen. To see it again, click your name at the top and choose "See what’s new".' },
      es: { sub:'de la dirección y la secretaría',
            oi1:'¡Hola, {n}! Soy Buddy 🐻',
            oi2:'Soy tu auxiliar aquí en el Hub. Por mí llegan los avisos de la dirección y de la secretaría, y también te cuento cuando haya novedad en las herramientas.',
            oi3:'Cada aviso tiene una casilla: márcala cuando lo hayas leído. Y tus alumnos que vayan a la tutoría aparecen aquí abajo.',
            ola:'Hola, {n}.', novo1:'Tienes 1 aviso nuevo.', novoN:'Tienes {q} avisos nuevos.',
            nada:'Ninguna novedad sin leer.',
            ntSub:'los tres más recientes', ntTodos:'Ver todos los avisos →', ntVazio:'Ningún aviso por ahora.', ntNovo:'nuevo', sino:'Abrir la Central de Avisos',
            antigos:'Ver los {q} ya leídos', antigo1:'Ver el aviso ya leído', esconder:'Ocultar los ya leídos',
            ciente:'Leído y enterado', urg:'Aviso urgente', tDir:'Dirección', tSec:'Secretaría', tNov:'Novedad', tEsc:'De la escuela', nome:'Central de Informes', tAniv:'Cumpleaños', anTit:'🎂 Cumpleaños de la semana', anSub:'de lunes a domingo', anVazio:'Ningún alumno tuyo cumple años esta semana.', anRec:'🎂 Cumpleaños de esta semana', anHoje:'¡es hoy!', anProx:'La próxima semana', anProxVazio:'Nadie la próxima semana.',
            ttTit:'🙋 Quién fue al Centro de Estudios', ttSub:'en las últimas 2 semanas', ttVazio:'Ningún alumno tuyo por ahora.',
            ttLink:'Ver la asistencia completa →', vi:'Visto', veio:' foi à tutoria',
            falar:'Ver la Central de Informes', saiu:'Las novedades salieron de la pantalla. Para verlas de nuevo, haz clic en tu nombre, arriba, y en "Ver las novedades".' }
    };
    function lang(){ return (typeof _lang !== 'undefined' && TX[_lang]) ? _lang : 'pt'; }
    function tx(k, v){ var t = TX[lang()][k] || TX.pt[k] || ''; if (v) Object.keys(v).forEach(function(x){ t = t.replace('{' + x + '}', v[x]); }); return t; }

    function sess(){ try{ return JSON.parse(localStorage.getItem('fisk_prof')||'null'); }catch(e){ return null; } }
    function como(){ var s = sess(); if (!s || !s.master) return ''; try{ return (JSON.parse(localStorage.getItem('fisk_actas')||'null')||{}).name||''; }catch(e){ return ''; } }
    function eu(){ var s = sess() || {}; return como() || s.name || ''; }
    function prim(){ var p = String(eu()).trim().split(/\s+/)[0] || ''; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }
    function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
    /* o texto de quem publica é texto puro: escapa, quebra a linha e liga só o que é endereço http(s) */
    function texto(t){
      return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
    }
    function post(body){
      var s = sess(); if (!s || !s.token) return Promise.reject(new Error('sem sessão'));
      body.token = s.token;
      return fiskFetch(FISK_HUB_EP, body);
    }
    function hojeIso(){ var d = new Date(); return d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2); }
    function ddmm(ms){ var d = new Date(ms); return ('0'+d.getDate()).slice(-2) + '/' + ('0'+(d.getMonth()+1)).slice(-2); }

    /* ── as novidades do Hub viram recado ── */
    function daNoticia(a, cientes){
      var t = a[lang()] || a.pt, s = sess() || {};
      var lista = [t.li1, t.li2, t.li3].filter(Boolean);
      var visto = false;
      try { visto = !!(window._hubNoticias && window._hubNoticias.visto(a.id, s.name)); } catch(e) {}
      return { id: 'fixo:' + a.id, quando: new Date((a.desde || '2026-09-01') + 'T12:00:00').getTime(), tag: 'nov', selo: t.selo,
               titulo: t.t, html: '<p>' + t.p1 + '</p>' + (t.p2 ? '<p>' + t.p2 + '</p>' : '') +
                 (lista.length ? '<ol>' + lista.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ol>' : '') +
                 (a.senha ? '<div class="bd-senha"><span>' + t.rot + '</span><b>' + a.senha + '</b></div>' : '') +
                 (t.cuidado ? '<div class="bd-cuidado">' + t.cuidado + '</div>' : '') + (t.p3 ? '<p>' + t.p3 + '</p>' : ''),
               link: a.link ? { href: a.link.href, rot: t.btnLink } : null, anexos: [],
               ciente: visto || !!cientes['fixo:' + a.id] };
    }
    function noticias(cientes, cb){
      var N = window._hubNoticias, s = sess() || {}, hoje = hojeIso(), out = [], espera = 0, fim = false;
      if (!N || !N.lista) return cb([]);
      function pronto(){ if (fim && !espera) cb(out); }
      N.lista.forEach(function(a){
        if (!a || !a.id || !a.ate || hoje > a.ate || (a.desde && hoje < a.desde)) return;
        if (a.publico === 'met') {
          espera++;
          try { N.publicoMet(s, function(ok){ if (ok) out.push(daNoticia(a, cientes)); espera--; pronto(); }); }
          catch(e) { espera--; }
          return;
        }
        out.push(daNoticia(a, cientes));
      });
      fim = true; pronto();
    }
    /* O AVISO CURTO NA TELA (Pedro, 26/11/2026): o backend 981 já grava curto, e os avisos antigos de aluno novo e de
       transferência (gravados longos antes) também aparecem curtos: "Aluno novo na turma de 4ª 13h45: Nome" e
       "Começa em 03/02." A turma vira dia e hora pelo fiskHorarioDaTurma do kit; sem horário legível, fica como veio. */
    var AV_DIAS = ['Dom', '2ª', '3ª', '4ª', '5ª', '6ª', 'Sáb'];
    function turmaCurta(t){
      var h = null; try { h = typeof fiskHorarioDaTurma === 'function' ? fiskHorarioDaTurma(t) : null; } catch (e) {}
      if (!h || !h.dias || !h.dias.length) return '';
      var hh = Math.floor(h.ini / 60), mm = h.ini % 60;
      return h.dias.map(function(d){ return AV_DIAS[d]; }).join('/') + ' ' + hh + 'h' + (mm ? ('0' + mm).slice(-2) : '');
    }
    /* O ALUNO ENVIOU UMA APRESENTAÇÃO PARA APROVAÇÃO (Slide Studio, 01/12/2026): o backend grava o aviso com tipo
       `slides` e id `slides|<apresentação>|<quando>`. O link abre a revisão daquele trabalho no portal, em outra aba,
       com a sessão do professor. Id fora do formato: sem link (o aviso continua aparecendo). */
    function slidesLink(a){
      var m = /^slides\|([A-Za-z][A-Za-z0-9_-]{5,39})\|/.exec(String(a.id || '')), s = sess();
      if (!m || !s || !s.token || typeof window.fiskSlidesUrl !== 'function') return null;
      return { href: window.fiskSlidesUrl(s.token, m[1]), rot: '🎞️ Ver e anotar', nova: true };
    }
    function avisoCurto(a){
      var t = String(a.titulo || ''), x = String(a.texto || ''), m;
      if ((a.tipo === 'matricula' || a.tipo === 'transferencia') && !/^Aluno novo na turma de (\d|Dom|Sáb)/.test(t) && (m = /^Aluno novo na turma (.+): ([^:]+)$/.exec(t))) {
        var c = turmaCurta(m[1]); if (c) t = 'Aluno novo na turma de ' + c + ': ' + m[2];
      }
      if (a.tipo === 'matricula' && (m = /^Começa em (\d{2}\/\d{2})(?:\/\d{4})?/.exec(x))) x = 'Começa em ' + m[1] + '.' + (/A pasta ainda não foi criada/.test(x) ? ' A pasta ainda não foi criada.' : '');
      if (a.tipo === 'transferencia' && (m = /^Veio da turma (.+?) \(([^)]+)\), transferido/.exec(x))) { var c2 = turmaCurta(m[1]); x = 'Veio da turma de ' + (c2 || m[1]) + ' (' + m[2] + ').'; }
      /* a aula experimental (Pedro, 26/11/2026): "Aula experimental na turma de 4ª 13h45: Nome" e "Em 02/12, às 13h45." */
      if (a.tipo === 'experimental' && !/^Aula experimental na turma de (\d|Dom|Sáb)/.test(t) && (m = /^Aula experimental na turma (.+): ([^:]+)$/.exec(t))) {
        var c3 = turmaCurta(m[1]); if (c3) t = 'Aula experimental na turma de ' + c3 + ': ' + m[2];
      }
      if (a.tipo === 'experimental' && (m = /^Em (\d{2}\/\d{2})(?:\/\d{4})?, às ([0-9h:]+)/.exec(x))) x = 'Em ' + m[1] + ', às ' + m[2] + '.';
      return { titulo: t, texto: x };
    }
    /* O RECADO DA ESCOLA (Pedro, 29/11/2026): um tópico curto da secretaria ou da coordenação (evento, prazo). Fica entre
       as novidades, sem "Li e estou ciente" e sem contar como não lido: é lembrete, não comunicado. Só para quem tem turma
       do nível marcado (fiskRecadoServe). Até janeiro, só a direção vê (fiskNovidades), como as outras novidades. */
    function recadoServe(i){
      if (i.tipo !== 'recado') return true;
      if (typeof fiskNovidades === 'function' && !fiskNovidades()) return false;
      return typeof fiskRecadoServe !== 'function' || fiskRecadoServe(i.nivel, fiskRecadoTagsDoProf(eu()));
    }
    function doInforme(i){
      if (i.tipo === 'recado') return { id: i.id, quando: i.quando, tag: 'esc', ic: '📌', titulo: '', html: '<p>' + texto(i.texto) + '</p>',
                                        anexos: [], link: null, ciente: true, recado: true, autor: i.autor };
      return { id: i.id, quando: i.quando, tag: i.origem === 'direcao' ? 'dir' : 'sec', titulo: esc(i.titulo), html: i.texto ? '<p>' + texto(i.texto) + '</p>' : '',
               anexos: i.anexos || [], link: null, ciente: !!i.ciente, autor: i.autor, urgente: !!i.urgente };
    }
    /* O INFORME URGENTE (Pedro, 16/11/2026): a secretaria ou a direção marca "urgente" e ele abre em tela cheia, por cima
       do Hub, até o professor marcar "Li e estou ciente". Um de cada vez; a direção vendo o Hub de um professor (como) só
       lê, sem a cortina. */
    var URG_VISTO = {};
    /* A FILA DA CIÊNCIA: { id do informe: { v: 1 marcou / 0 desmarcou, q: quando, ok: quando o servidor confirmou } }, por
       professor, no aparelho. O que falhar vai de novo a cada leitura do mural (3 min), quando a internet volta e na próxima
       entrada. A confirmada ainda vale na tela até chegar um mural pedido DEPOIS dela: o guardado no aparelho é de antes, e
       reabria o informe urgente na volta à home. A chave fica fora dos prefixos que o Sair apaga: só tem o id do informe, nada de aluno. A direção "vendo
       como" não usa a fila (o pedido iria no nome dela). */
    var CIENTE_DIAS = 60, cienteMem = {}, cienteIndo = {};
    function cienteChave(){ return 'fisk_ciente_fila:' + String((sess() || {}).name || ''); }
    function cienteFila(){
      if (como()) return {};
      var k = cienteChave(), f = null;
      try { f = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
      f = cienteMem[k] || (f && typeof f === 'object' ? f : {});
      Object.keys(f).forEach(function(id){ if (!f[id] || Date.now() - f[id].q > CIENTE_DIAS * 86400000) delete f[id]; });
      return f;
    }
    function cienteGrava(f){
      var k = cienteChave(); delete cienteMem[k];
      try { if (Object.keys(f).length) localStorage.setItem(k, JSON.stringify(f)); else localStorage.removeItem(k); }
      catch (e) { cienteMem[k] = f; }   /* aparelho sem espaço: vale enquanto a página estiver aberta */
    }
    function cienteGuarda(id, marcou){ if (como()) return; var f = cienteFila(); f[id] = { v: marcou ? 1 : 0, q: Date.now() }; cienteGrava(f); cienteManda(); }
    function cienteManda(){
      var f = cienteFila(), k = cienteChave();
      Object.keys(f).forEach(function(id){
        if (cienteIndo[id] || f[id].ok) return;
        var foi = f[id]; cienteIndo[id] = 1;
        post({ action: 'informeCiente', id: id, desfaz: foi.v ? 0 : 1 }).then(function(j){
          delete cienteIndo[id];
          if (!j || !j.ok || cienteChave() !== k) return;
          var g = cienteFila(), mudou = g[id] && g[id].v !== foi.v;   /* marcou e desmarcou no meio do envio: vai o último */
          if (g[id] && !mudou) g[id].ok = Date.now();
          cienteGrava(g); if (mudou) cienteManda();
        }).catch(function(){ delete cienteIndo[id]; });
      });
    }
    /* o que o professor já marcou vale na tela, mesmo que o servidor ainda não saiba */
    function cienteAplica(ji){
      var f = cienteFila();
      ((ji && ji.informes) || []).forEach(function(i){ if (f[i.id]) i.ciente = !!f[i.id].v; });
    }
    /* chegou um mural pedido em `desde`: as confirmadas antes disso já estão nele */
    function cienteLimpa(desde){
      var f = cienteFila();
      Object.keys(f).forEach(function(id){ if (f[id].ok && f[id].ok < desde) delete f[id]; });
      cienteGrava(f);
    }
    window.addEventListener('online', cienteManda);
    function urgentes(lista){
      if (como() || document.querySelector('.urg-cortina')) return;
      var u = lista.filter(function(i){ return i.urgente && !i.ciente && !URG_VISTO[i.id]; })[0];
      if (!u) return;
      URG_VISTO[u.id] = 1;
      var ov = document.createElement('div'); ov.className = 'urg-cortina'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      var anexos = (u.anexos || []).map(function(a){
        return a.imagem ? '<a class="bd-img" href="' + esc(a.url) + '" target="_blank" rel="noopener"><img alt="' + esc(a.nome) + '" src="' + esc(a.mini) + '"></a>'
                        : '<a class="bd-arq" href="' + esc(a.url) + '" target="_blank" rel="noopener">📎 ' + esc(a.nome) + '</a>';
      }).join('');
      ov.innerHTML = '<div class="urg-card"><p class="urg-faixa">🚨 ' + esc(tx('urg')) + '</p>' +
        '<p class="urg-de"><span class="bd-tag t-' + (u.origem === 'direcao' ? 'dir' : 'sec') + '">' + esc(tx(u.origem === 'direcao' ? 'tDir' : 'tSec')) + '</span> ' + ddmm(u.quando) + '</p>' +
        '<h2 class="urg-tit">' + esc(u.titulo) + '</h2>' + (u.texto ? '<div class="urg-tx bd-tx"><p>' + texto(u.texto) + '</p></div>' : '') + anexos +
        '<button type="button" class="urg-ok">✅ ' + esc(tx('ciente')) + '</button></div>';
      document.body.appendChild(ov);
      var bt = ov.querySelector('.urg-ok'); bt.focus();
      /* A CIÊNCIA NÃO PRENDE A TELA (31/12/2026, auditoria T5): antes a cortina só saía quando o servidor confirmava; com ele
         falhando, a home ficava trancada minutos antes da aula. Agora fica guardada no aparelho, a tela abre na hora e o
         envio segue por trás (cienteManda). */
      bt.addEventListener('click', function(){
        cienteGuarda(u.id, true);
        u.ciente = true; ov.remove();
        msgs.forEach(function(m){ if (m.id === u.id) m.ciente = true; });
        var b = chat.querySelector('[data-id="' + u.id + '"]');
        if (b) { b.classList.add('lido'); var c = b.querySelector('input'); if (c) c.checked = true; }
        urgentes(lista); conta();   /* nesta ordem: havendo outro urgente, o painel espera por ele */
      });
    }

    /* ── a bolha de um recado ── */
    var ROT = { dir: 'tDir', sec: 'tSec', nov: 'tNov', aniv: 'tAniv', esc: 'tEsc' };
    function bolha(m){
      var d = document.createElement('div');
      d.className = 'bd-msg bd-rec' + (m.ciente ? ' lido' : '');
      d.setAttribute('data-id', m.id);
      var anexos = (m.anexos || []).map(function(a){
        return a.imagem
          ? '<a class="bd-img" href="' + esc(a.url) + '" target="_blank" rel="noopener"><img alt="' + esc(a.nome) + '" loading="lazy" src="' + esc(a.mini) + '"></a>'
          : '<a class="bd-arq" href="' + esc(a.url) + '" target="_blank" rel="noopener">📎 ' + esc(a.nome) + '</a>';
      }).join('');
      /* AS CAPAS ILUSTRADAS (Pedro, 26/11/2026, mock 1 aprovado): cada recado abre com uma capa na cor do tipo e a
         ilustração dele; o corpo fica embaixo, em branco. Lido, a capa desbota (CSS .lido). */
      var IC = { dir: '🧑‍🏫', sec: '🎒', nov: '✨', aniv: '🎂' }, ic = m.urgente ? '🚨' : (m.ic || IC[m.tag] || '📣');
      d.innerHTML =
        '<div class="bd-capa c-' + (m.urgente ? 'urg' : m.tag) + '"><span class="bd-em" aria-hidden="true">' + ic + '</span>' +
          '<span class="bd-tag t-' + m.tag + '">' + esc(m.tag === 'nov' && m.selo ? m.selo : tx(ROT[m.tag])) + '</span>' + (m.urgente ? '<span class="bd-tag t-urg">' + esc(tx('urg')) + '</span>' : '') + '<small>' + ddmm(m.quando) + '</small></div>' +
        '<div class="bd-corpo">' +
        (m.titulo ? '<b class="bd-t">' + m.titulo + '</b>' : '') +
        '<div class="bd-tx">' + m.html + '</div>' + anexos +
        (m.link ? '<a class="bd-ir" href="' + esc(m.link.href) + '"' + (m.link.nova ? ' target="_blank" rel="noopener"' : '') + '>' + m.link.rot + '</a>' : '') +
        (m.recado ? '' : '<label class="bd-ck"><input type="checkbox"' + (m.ciente ? ' checked' : '') + (como() ? ' disabled' : '') + '> ' + esc(tx('ciente')) + '</label>') + '</div>';
      if (m.recado) { d.classList.remove('lido'); d.classList.add('bd-recado'); return d; }
      d.querySelector('input').addEventListener('change', function(ev){
        var marcou = ev.target.checked;
        m.ciente = marcou; d.classList.toggle('lido', marcou); conta();
        if (m.local) { try { if (marcou) localStorage.setItem(m.local, '1'); else localStorage.removeItem(m.local); } catch (e) {} return; }
        if (m.aviso) post({ action: 'avisosLido', ids: [m.avId], desfaz: marcou ? 0 : 1 }).catch(function(){});
        else cienteGuarda(m.id, marcou);
      });
      return d;
    }
    function fala(t){ var d = document.createElement('div'); d.className = 'bd-msg'; d.innerHTML = t; return d; }
    function digitando(t){
      if (CALMO) return 0;
      var n = String(t || '').replace(/<[^>]*>/g, '').length, sorte = 0.75 + Math.random() * 0.6;
      return Math.max(900, Math.min(2600, Math.round((800 + n * 14) * sorte)));
    }

    var msgs = [], tut = [], vez = 0, assinatura = '', leitura = 0, naoLidos = 0;
    /* O NÚMERO AO LADO DO NOME (Pedro, 06/10/2026): quem tirou o Buddy da tela não tinha mais sinal nenhum de
       recado novo. O número fica no botão do nome do professor, lá em cima, e no item "Falar com o Buddy". */
    function noNome(){
      var bt = document.querySelector('.fisk-user-btn'); if (!bt) return;
      var b = bt.querySelector('.fu-n');
      if (!b) { b = document.createElement('span'); b.className = 'fu-n'; bt.insertBefore(b, bt.querySelector('.fu-seta')); }
      b.hidden = !naoLidos; b.textContent = naoLidos > 9 ? '9+' : String(naoLidos);
      var it = document.querySelector('.fu-buddy .fu-n2'); if (it) { it.hidden = !naoLidos; it.textContent = b.textContent; }
      sinoTopo(naoLidos);
    }
    var abriuSozinho = false;
    /* MINIMIZAR (Pedro, 26/11/2026: o botão "_" no topo). Fica só a faixa roxa, com o número; vale para este aparelho.
       Para não repetir o problema de 16/11 (professor que não via os informes), ela ABRE SOZINHA quando chega um
       recado novo, além dos que já estavam por ler na hora de minimizar. */
    var MIN_K = 'hub_central_min';
    function minLe(){ try { return JSON.parse(localStorage.getItem(MIN_K) || 'null'); } catch (e) { return null; } }
    function minAplica(min){
      var a = document.getElementById('avisos'), b = document.getElementById('bdMin'); if (!a || !b) return;
      a.classList.toggle('minimizada', min); b.textContent = min ? '▢' : '_';
      b.setAttribute('aria-expanded', String(!min)); b.title = min ? 'Abrir a Central de Informes' : 'Minimizar';
      b.setAttribute('aria-label', min ? 'Abrir a Central de Informes' : 'Minimizar a Central de Informes');
    }
    function minVerifica(n){
      var m = minLe();
      if (m && n > (m.n || 0)) { try { localStorage.removeItem(MIN_K); } catch (e) {} minAplica(false); return; }
      if (m) minAplica(true);
    }
    (function(){
      var b = document.getElementById('bdMin'); if (!b) return;
      if (minLe()) minAplica(true);
      b.addEventListener('click', function(){
        var vai = !document.getElementById('avisos').classList.contains('minimizada');
        try { if (vai) localStorage.setItem(MIN_K, JSON.stringify({ n: naoLidos, em: Date.now() })); else localStorage.removeItem(MIN_K); } catch (e) {}
        minAplica(vai);
      });
    })();
    function conta(){
      /* o número do Buddy conta só o que pede ciência; a tutoria é informação, não pendência */
      var n = msgs.filter(function(m){ return !m.ciente; }).length;
      sinoN.hidden = !n; sinoN.textContent = n > 9 ? '9+' : String(n);
      $$('bdN').hidden = !n; $$('bdN').textContent = sinoN.textContent;
      naoLidos = n; noNome(); minVerifica(n);
      /* HÁ NOVIDADE SEM LER: O MURAL ABRE SOZINHO (Pedro, 06/10/2026). O Carlos abriu o Hub com o mural minimizado
         e não viu que ele existia. Uma vez por carregamento; quem tirou o mural da tela (✕) continua sem ele, e
         quem não tem nada por ler fica como deixou. */
      /* no computador o mural já está sempre aberto; no celular ele abre sozinho uma vez por entrada se há o que ler */
      /* no computador, sem a coluna (04/12/2026), quem avisa é o sino do banner e o cartão "Central de Informes" da
         prateleira; o painel abrir sozinho a cada entrada cobriria a home. No celular continua abrindo uma vez. */
      /* com o informe urgente na tela, não: o painel abria por cima dele e cobria o "Li e estou ciente" (31/12/2026) */
      if (n && !abriuSozinho && !largoFixo() && !LARGO.matches && !document.querySelector('.urg-cortina')) { abriuSozinho = true; abre(true); }
      sinoTopo(n); ultimos();
      ttN.hidden = !tut.length; ttN.textContent = String(tut.length);
    }
    /* O MURAL (Pedro, 06/10/2026). A coluna deixou de ser o Buddy: é o radar de novidades da escola, uma circular.
       Sem saudação e sem pontinhos; o que ainda não foi lido fica em cima, do mais novo para o mais antigo, e o
       que já foi lido se recolhe embaixo. O urso ficou só para o auxiliar de IA (buddy.html). */
    /* O SINO AO LADO DO NOME (Pedro, 04/12/2026): no banner, entre a busca e o menu do nome, com o número do que falta ler.
       O menu nasce no login, então o sino espera por ele (conta() chama de novo a cada leitura). */
    function sinoTopo(n){
      var wrap = document.querySelector('.hero .fisk-user'); if (!wrap) return;
      var b = wrap.querySelector('.fisk-sino-btn');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'fisk-sino-btn';
        b.innerHTML = '<span aria-hidden="true">🔔</span><span class="fs-n" hidden></span>';
        b.addEventListener('click', function(e){ e.stopPropagation(); abre(true); });
        wrap.insertBefore(b, wrap.querySelector('.fisk-user-btn')); wrap.classList.add('com-sino');
      }
      b.setAttribute('aria-label', tx('sino') + (n ? ' (' + n + ')' : '')); b.title = tx('sino');
      var c = b.querySelector('.fs-n'); c.hidden = !n; c.textContent = n > 9 ? '9+' : String(n);
      b.classList.toggle('tem', !!n);
    }
    /* O CARTÃO DOS ÚLTIMOS INFORMES (Pedro, 04/12/2026): os três mais recentes, do mais novo para o mais antigo; tocar
       num deles abre a Central já nele. */
    function ultimos(){
      if (!ntCard) return;
      $$('ntTit').innerHTML = '🔔 ' + esc(tx('nome')) + '<small>' + esc(tx('ntSub')) + '</small>';
      $$('ntTodos').textContent = tx('ntTodos');
      ntCard.hidden = false;
      var n = msgs.filter(function(m){ return !m.ciente; }).length;
      ntN.hidden = !n; ntN.textContent = n > 9 ? '9+' : String(n);
      var tres = msgs.slice().sort(function(a, b){ return (b.quando || 0) - (a.quando || 0); }).slice(0, 3);
      if (!tres.length) { ntLista.innerHTML = '<p class="av-vazio">' + esc(tx('ntVazio')) + '</p>'; return; }
      var IC = { dir: '🧑‍🏫', sec: '🎒', nov: '✨', aniv: '🎂' }, tmp = document.createElement('div');
      ntLista.innerHTML = '';
      tres.forEach(function(m){
        tmp.innerHTML = m.titulo || m.html || ''; var txt = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
        var it = document.createElement('button'); it.type = 'button'; it.className = 'tt-it nt-it' + (m.ciente ? ' lido' : '');
        it.innerHTML = '<i class="nt-ic" aria-hidden="true">' + (m.urgente ? '🚨' : (m.ic || IC[m.tag] || '📣')) + '</i><span><b>' + esc(txt) + '</b><small>' +
          esc(m.tag === 'nov' && m.selo ? m.selo : tx(ROT[m.tag] || 'tEsc')) + ' · ' + ddmm(m.quando) + (m.ciente ? '' : ' · <em>' + esc(tx('ntNovo')) + '</em>') + '</small></span>';
        it.addEventListener('click', function(){
          abre(true);
          setTimeout(function(){
            var alvo = chat.querySelector('[data-id="' + String(m.id).replace(/"/g, '') + '"]'); if (!alvo) return;
            var h = alvo.closest('.bd-hist'); if (h && h.hidden) { var bt = h.previousElementSibling; if (bt) bt.click(); }
            alvo.scrollIntoView({ block: 'center', behavior: CALMO ? 'auto' : 'smooth' });
            alvo.classList.add('nt-pisca'); setTimeout(function(){ alvo.classList.remove('nt-pisca'); }, 1600);
          }, 260);
        });
        ntLista.appendChild(it);
      });
    }
    if (ntCard) $$('ntTodos').addEventListener('click', function(){ abre(true); });
    function conversa(){
      ++vez; chat.innerHTML = '';
      var lidos = msgs.filter(function(m){ return m.ciente && !m.recado; }).reverse(), novos = msgs.filter(function(m){ return !m.ciente || m.recado; }).reverse();
      if (!novos.length) { var v = document.createElement('p'); v.className = 'av-vazio'; v.textContent = tx('nada'); chat.appendChild(v); }
      novos.forEach(function(m){ chat.appendChild(bolha(m)); });
      if (lidos.length) {
        var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'bd-antigos';
        var cxA = document.createElement('div'); cxA.className = 'bd-hist'; cxA.hidden = true;
        var rot = function(){ bt.textContent = cxA.hidden ? (lidos.length === 1 ? tx('antigo1') : tx('antigos', { q: lidos.length })) + ' ▾' : tx('esconder') + ' ▴'; };
        lidos.forEach(function(m){ cxA.appendChild(bolha(m)); });
        bt.addEventListener('click', function(){ cxA.hidden = !cxA.hidden; rot(); });
        rot(); chat.appendChild(bt); chat.appendChild(cxA);
      }
      chat.scrollTop = 0;
    }
    /* OS ANIVERSARIANTES (Pedro, 23/10/2026): o cartão da home e um recado no mural, uma vez por semana. O recado é
       só informação, mas pede o "ciente" como os outros, para o professor não deixar passar; o ciente fica no
       aparelho (não há o que registrar no servidor). */
    var DOW = { pt: ['dom','seg','ter','qua','qui','sex','sáb'], en: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], es: ['dom','lun','mar','mié','jue','vie','sáb'] };
    function dataAniv(a){
      var h = new Date(), ano = h.getFullYear(), d = new Date(ano, a.mes - 1, a.dia);
      if (h.getMonth() === 11 && a.mes === 1) d = new Date(ano + 1, a.mes - 1, a.dia);
      if (h.getMonth() === 0 && a.mes === 12) d = new Date(ano - 1, a.mes - 1, a.dia);
      return d;
    }
    function diaAniv(a){
      var d = dataAniv(a);
      return (DOW[lang()] || DOW.pt)[d.getDay()] + ' ' + ('0' + a.dia).slice(-2) + '/' + ('0' + a.mes).slice(-2);
    }
    function anivPassou(a){ var h = new Date(); h.setHours(0, 0, 0, 0); return !a.hoje && !a.proxima && dataAniv(a) < h; }
    function segundaISO(){ var h = new Date(); h.setDate(h.getDate() - ((h.getDay() + 6) % 7)); return h.getFullYear() + '-' + ('0' + (h.getMonth() + 1)).slice(-2) + '-' + ('0' + h.getDate()).slice(-2); }
    /* a semana que vem vem junto, embaixo (Pedro, 24/10/2026: "para o professor se planejar"); o número e o recado
       do mural contam só esta semana */
    function anivDesta(){ return aniv.filter(function(a){ return !a.proxima; }); }
    function aniversarios(){
      if (!anCard) return;
      $$('anTit').innerHTML = esc(tx('anTit'));   /* sem o "de segunda a domingo" (Pedro, 29/11/2026) */
      var esta = anivDesta(), prox = aniv.filter(function(a){ return a.proxima; });
      var item = function(a){
        return '<div class="tt-it an-it' + (a.hoje ? ' hoje' : '') + (a.proxima ? ' prox' : '') + (anivPassou(a) ? ' passou' : '') + '"><i class="an-bolo" aria-hidden="true">🎂</i><span><b>' + esc(a.nome) +
          (a.hoje ? ' <em>' + esc(tx('anHoje')) + '</em>' : '') + '</b><small>' + esc(diaAniv(a)) + ' · ' + esc(a.turma) + '</small></span></div>';
      };
      anCard.hidden = false; anN.hidden = !esta.length; anN.textContent = String(esta.length);
      anLista.innerHTML = (esta.length ? esta.map(item).join('') : '<p class="av-vazio">' + esc(tx('anVazio')) + '</p>') +
        '<p class="an-prox">' + esc(tx('anProx')) + '</p>' + (prox.length ? prox.map(item).join('') : '<p class="av-vazio">' + esc(tx('anProxVazio')) + '</p>');
    }
    function recadoAniv(){
      /* SAIU DA CENTRAL DE INFORMES (Pedro, 26/11/2026): os aniversariantes já têm o card próprio na prateleira "Em aula" */
      return [];
      var aniv = anivDesta();
      if (!aniv.length) return [];
      var chave = 'fisk_aniv_ciente:' + segundaISO() + ':' + (eu() || '');
      var lido = false; try { lido = localStorage.getItem(chave) === '1'; } catch (e) {}
      var h = new Date(); h.setDate(h.getDate() - ((h.getDay() + 6) % 7)); h.setHours(8, 0, 0, 0);
      return [{ id: 'aniv|' + segundaISO(), local: chave, quando: h.getTime(), tag: 'aniv', titulo: esc(tx('anRec')),
        html: '<ul class="an-rec">' + aniv.map(function(a){ return '<li><b>' + esc(a.nome) + '</b> · ' + esc(diaAniv(a)) + (a.hoje ? ' 🎉 ' + esc(tx('anHoje')) : '') + '<br><small>' + esc(a.turma) + '</small></li>'; }).join('') + '</ul>',
        anexos: [], link: null, ciente: lido }];
    }
    function tutoria(){
      $$('ttTit').innerHTML = esc(tx('ttTit')) + '<small>' + esc(tx('ttSub')) + '</small>';
      $$('ttLink').textContent = tx('ttLink');
      ttCard.hidden = false;
      if (!tut.length) { ttLista.innerHTML = '<p class="av-vazio">' + esc(tx('ttVazio')) + '</p>'; return; }
      ttLista.innerHTML = '';
      /* SEM CAIXINHA (Pedro, 06/10/2026): é só para o professor saber quem veio. Um quadrado para clicar dava a
         entender que havia algo a fazer com a informação. O ✓ é desenho, não botão. */
      tut.forEach(function(a){
        var l = document.createElement('div'); l.className = 'tt-it';
        var nome = String(a.titulo || '').replace(/ foi à tutoria$/, '');
        l.innerHTML = '<i class="tt-ok" aria-hidden="true">✓</i><span><b>' + esc(nome) + '</b><small>' + esc(a.texto) + '</small></span>';
        ttLista.appendChild(l);
      });
    }

    function carrega(forcar){
      var s = sess(); if (!s || !s.token) return Promise.resolve(false);
      var bdS = $$('bdSub'); if (bdS) bdS.textContent = tx('sub');   /* o subtítulo saiu da tela em 26/11/2026 (Pedro) */
      $$('bdNome').textContent = '📣 ' + tx('nome');
      var pedido = ++leitura;   /* duas leituras no ar: só a mais nova desenha */
      /* A VOLTA À HOME SEM CORTINA (Pedro, 26/10/2026: "parece que ele tem que carregar tudo toda vez"). A última resposta
         do mural fica guardada no aparelho (localStorage com dono e validade de um dia, fiskCacheGuarda; até 31/10/2026 era
         sessionStorage, que a aba nova de cada ferramenta não herda): na volta de uma ferramenta o mural se desenha na hora
         com ela e a leitura nova corre por trás, redesenhando só se algo mudou (a assinatura agora inclui o "ciente"). */
      var chaveMural = 'hub:mural:' + eu();
      var guardado = fiskCacheLe(chaveMural, FISK_CACHE_DIA);
      if (guardado) desenhaMural(guardado, pedido);
      /* um pedido só (profHome) quando é o professor na própria conta; a direção "vendo como" continua pelas três rotas,
         que aceitam `como`. Se o profHome não vier (rota desconhecida, rede), caem as três chamadas antigas. */
      var pediu = Date.now(), ph = profHome(forcar);
      if (ph.quando && ph.quando < pediu) pediu = ph.quando;   /* a leitura da abertura saiu antes */
      return ph.then(function(r){
        if (r) return [r.informes || null, r.avisos || null, r.aniversariantes || null];
        var inf = post({ action: 'informesLer', como: como() }).catch(function(){ return null; });
        var avs = post({ action: 'avisosLer', como: como() }).catch(function(){ return null; });
        var ans = post({ action: 'aniversariantesProf', como: como() }).catch(function(){ return null; });
        return Promise.all([inf, avs, ans]);
      }).then(function(r){
        if (!como()) cienteManda();
        if (r[0] && r[0].ok === true) { if (!como()) cienteLimpa(pediu); fiskCacheGuarda(chaveMural, r); }
        desenhaMural(r, pedido);
        return !!(r[0] && r[0].ok === true);
      });
    }
    /* o profHome da abertura (window.__fiskProfHome, pedido antes da primeira pintura) serve uma vez; depois, um novo */
    function profHome(forcar){
      var s = sess(); if (!s || !s.token || s.master || s.viewingAs || typeof window.fiskProfHomePede !== 'function') return Promise.resolve(null);
      var p = window.__fiskProfHome;
      if (!forcar && p && p.quando && Date.now() - p.quando < 60000) return p;
      p = window.__fiskProfHome = window.fiskProfHomePede(s.token, post);
      return p;
    }
    function temMuralGuardado(){ return !!fiskCacheLe('hub:mural:' + eu(), FISK_CACHE_DIA); }
    /* A EXPERIMENTAL QUE VIROU MATRÍCULA (Pedro, 09/11/2026: "uma grande animação quando o professor receber a notícia de
       que uma aula experimental dele foi convertida em matrícula"). O aviso 'exp_fechou' chega pelo sino (o backend o
       grava quando a secretaria marca "fechou" ou lança a matrícula a partir da experimental). A festa toma a tela inteira
       uma vez por aviso, neste aparelho (localStorage), e nunca para a direção "vendo como". Com o "menos movimento" do
       sistema ligado, a mesma festa fica parada: sem raios girando e com pouco confete. */
    function festaExpFechou(lista){
      var fila = (lista || []).filter(function(a){ try { return !localStorage.getItem('hub:expfesta:' + a.id); } catch(e) { return true; } });
      if (!fila.length || document.getElementById('hubExpFesta')) return;
      var a = fila[0], nome = String(a.titulo || '').replace(/^.*?:\s*/, '').replace(/!$/, '') || 'Aluno novo';
      var suave = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (!document.getElementById('hubExpFestaCss')) {
        var st = document.createElement('style'); st.id = 'hubExpFestaCss';
        st.textContent =
          '#hubExpFesta{position:fixed;inset:0;z-index:10070;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 40%,#2b4fb8 0%,#14245e 55%,#0a1437 100%);overflow:hidden;animation:hef-in .5s ease-out both}' +
          '#hubExpFesta .raios{position:absolute;left:50%;top:42%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;background:repeating-conic-gradient(rgba(255,255,255,.07) 0 9deg,transparent 9deg 18deg);animation:hef-gira 40s linear infinite;pointer-events:none}' +
          '#hubExpFesta .c{position:relative;max-width:560px;width:100%;text-align:center;color:#fff}' +
          '#hubExpFesta .trofeu{font-size:clamp(84px,22vw,150px);line-height:1;display:inline-block;filter:drop-shadow(0 12px 30px rgba(0,0,0,.35));animation:hef-pula 1.1s cubic-bezier(.2,.8,.3,1.3) both,hef-balanca 2.6s ease-in-out 1.1s infinite}' +
          '#hubExpFesta .selo{display:inline-block;margin:18px 0 6px;background:#d4e909;color:#14245e;font-weight:900;letter-spacing:.08em;text-transform:uppercase;font-size:.8rem;padding:.35rem .8rem;border-radius:999px;animation:hef-sobe .5s .5s ease-out both}' +
          '#hubExpFesta h2{margin:.35rem 0 .2rem;font-size:clamp(1.5rem,5.5vw,2.3rem);line-height:1.15;font-weight:900;animation:hef-sobe .5s .65s ease-out both}' +
          '#hubExpFesta .nome{font-size:clamp(2rem,9vw,3.6rem);font-weight:900;line-height:1.05;margin:.3rem 0 .6rem;background:linear-gradient(90deg,#fde68a,#d4e909,#86efac,#fde68a);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:hef-sobe .6s .85s ease-out both,hef-brilho 4s linear 1.4s infinite;overflow-wrap:anywhere}' +
          '#hubExpFesta p.t{margin:0 auto 1.4rem;max-width:30rem;font-size:1.02rem;line-height:1.5;color:#dbe4ff;animation:hef-sobe .5s 1.05s ease-out both}' +
          '#hubExpFesta button{font:inherit;font-weight:900;font-size:1.05rem;border:0;border-radius:999px;padding:.85rem 1.6rem;background:#d4e909;color:#14245e;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.3);animation:hef-sobe .5s 1.25s ease-out both}' +
          '#hubExpFesta button:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
          '#hubExpFesta canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
          '@keyframes hef-in{from{opacity:0}to{opacity:1}}@keyframes hef-gira{to{transform:rotate(360deg)}}' +
          '@keyframes hef-pula{0%{transform:scale(.2) translateY(60px);opacity:0}60%{transform:scale(1.15) translateY(-10px);opacity:1}100%{transform:scale(1) translateY(0)}}' +
          '@keyframes hef-balanca{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}' +
          '@keyframes hef-sobe{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}@keyframes hef-brilho{to{background-position:300% 0}}' +
          '@media (prefers-reduced-motion: reduce){#hubExpFesta .raios,#hubExpFesta .trofeu,#hubExpFesta .nome{animation:none}#hubExpFesta *{animation-duration:.01s!important;animation-delay:0s!important}}';
        document.head.appendChild(st);
      }
      var d = document.createElement('div'); d.id = 'hubExpFesta'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'hubExpFestaTit');
      d.innerHTML = '<div class="raios" aria-hidden="true"></div><canvas aria-hidden="true"></canvas><div class="c"><div class="trofeu" aria-hidden="true">🏆</div><br>' +
        '<span class="selo">Aula experimental</span><h2 id="hubExpFestaTit">A sua aula virou matrícula!</h2>' +
        '<div class="nome">' + esc(nome) + '</div>' + (a.texto ? '<p class="t">' + esc(a.texto) + '</p>' : '') +
        '<button type="button">Comemorar! 🎉' + (fila.length > 1 ? ' (mais ' + (fila.length - 1) + ')' : '') + '</button></div>';
      document.body.appendChild(d);
      var cv = d.querySelector('canvas'), ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, vivo = true;
      var cores = ['#d4e909', '#fde68a', '#f472b6', '#60a5fa', '#34d399', '#fb923c', '#ffffff', '#a78bfa'], P = [];
      function chuva(n){ for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: -20 - Math.random() * H * .6, vx: (Math.random() - .5) * 2.5, vy: 1.5 + Math.random() * 3.5, g: .03, r: Math.random() * 6, vr: (Math.random() - .5) * .25, w: 6 + Math.random() * 7, h: 8 + Math.random() * 8, c: cores[i % cores.length], vida: 1e9 }); }
      function fogo(x, y){ var c = cores[Math.floor(Math.random() * cores.length)]; for (var i = 0; i < 70; i++) { var ang = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5.5; P.push({ x: x, y: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: .06, r: 0, vr: 0, w: 4, h: 4, c: c, vida: 70 + Math.random() * 30, fogo: true }); } }
      chuva(suave ? 40 : 220);
      var tiros = suave ? [] : [300, 900, 1500, 2300, 3200, 4300].map(function(ms){ return setTimeout(function(){ if (vivo) fogo(W * (.15 + Math.random() * .7), H * (.12 + Math.random() * .35)); }, ms); });
      (function passo(){
        if (!vivo) return; ctx.clearRect(0, 0, W, H);
        P = P.filter(function(p){ return p.y < H + 30 && p.vida > 0; });
        P.forEach(function(p){ p.vx *= p.fogo ? .97 : 1; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.r += p.vr; p.vida--;
          ctx.save(); ctx.globalAlpha = p.fogo ? Math.max(0, Math.min(1, p.vida / 40)) : 1; ctx.fillStyle = p.c; ctx.translate(p.x, p.y); ctx.rotate(p.r);
          if (p.fogo) { ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * .6); ctx.restore(); });
        if (!suave && P.length < 60 && Math.random() < .2) chuva(12);
        requestAnimationFrame(passo);
      })();
      /* a fanfarra: curta e alegre (o professor pode estar em sala; é uma vez só) */
      var tocou = false;
      function fanfarra(){ try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC || tocou) return; var ac = new AC(); if (ac.state !== 'running') { ac.close(); return; } tocou = true; var t0 = ac.currentTime + .05;
        [[523.25, 0], [659.25, .12], [783.99, .24], [1046.5, .4], [783.99, .62], [1046.5, .74]].forEach(function(n){ var o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = n[0];
          g.gain.setValueAtTime(.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(.08, t0 + n[1] + .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + n[1] + (n[1] > .7 ? .9 : .35));
          o.connect(g); g.connect(ac.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + 1); });
        setTimeout(function(){ try { ac.close(); } catch(e) {} }, 2500); } catch(e) {} }
      /* o navegador pode barrar o som antes do primeiro toque na página: aí a fanfarra toca no clique do "Comemorar" */
      fanfarra();
      var bt = d.querySelector('button'); try { bt.focus(); } catch(e) {}
      function fecha(){
        if (!tocou) { fanfarra(); if (tocou) { setTimeout(fechaJa, 900); return; } }
        fechaJa();
      }
      function fechaJa(){
        vivo = false; tiros.forEach(clearTimeout); d.remove(); document.removeEventListener('keydown', tecla);
        try { localStorage.setItem('hub:expfesta:' + a.id, String(Date.now())); } catch(e) {}
        try { if (window.FiskAvatarFesta) FiskAvatarFesta.viva({ selo: '🏆', som: false }); } catch(e) {}
        if (fila.length > 1) setTimeout(function(){ festaExpFechou(fila.slice(1)); }, 500);
      }
      function tecla(e){ if (e.key === 'Escape') fecha(); }
      bt.addEventListener('click', fecha); document.addEventListener('keydown', tecla);
    }
    function desenhaMural(r, pedido){
        if (r[2] && r[2].ok) aniv = r[2].aniversariantes || [];
        if (pedido !== leitura) return;
        var ji = r[0], ja = r[1], cientes = {};
        ((ji && ji.cientes) || []).forEach(function(id){ cientes[id] = true; });
        cienteAplica(ji); var naFila = cienteFila();
        Object.keys(naFila).forEach(function(id){ cientes[id] = !!naFila[id].v; });
        var corte = Date.now() - 14 * 86400000;
        if (ja && ja.ok) tut = (ja.avisos || []).filter(function(a){ return a.tipo === 'tutoria' && a.quando >= corte; });
        /* O RETORNO DA SECRETARIA (22/10/2026): "foi impresso", "foi enviado à família", "não será impresso". O servidor
           gravava esses avisos desde 20/10 e o mural não os mostrava (só a tutoria). Entram como recado, com o "Ciente"
           marcando o aviso como lido e o link para os pedidos. */
        var pedidos = (ja && ja.ok ? ja.avisos || [] : []).filter(function(a){ return (a.tipo === 'impressao' || a.tipo === 'transferencia' || a.tipo === 'matricula' || a.tipo === 'experimental' || a.tipo === 'exp_fechou' || a.tipo === 'slides') && a.quando >= corte; }).map(function(a){
          /* transferência de aluno entre turmas, aluno novo matriculado pelo portal e aula experimental na turma (Portal da Secretaria, 23/10/2026): recado sem link */
          var cu = avisoCurto(a);
          return { id: 'av|' + a.id, avId: a.id, aviso: true, quando: a.quando, tag: 'sec', titulo: esc(cu.titulo),
                   ic: { impressao: '🖨️', transferencia: '🔁', matricula: '🎒', experimental: '🧪', exp_fechou: '🎉', slides: '🎞️' }[a.tipo] || '',
                   html: cu.texto ? '<p>' + texto(cu.texto) + '</p>' : '', anexos: [], link: a.tipo === 'impressao' ? { href: 'imprimir.html#meus', rot: '📬 Ver meus pedidos' } : a.tipo === 'slides' ? slidesLink(a) : null, ciente: !!a.lido };
        });
        tutoria(); aniversarios();
        if (ja && ja.ok && !como()) festaExpFechou((ja.avisos || []).filter(function(a){ return a.tipo === 'exp_fechou' && !a.lido && a.quando >= corte; }));
        try { document.dispatchEvent(new Event('hub-mural-pronto')); } catch (e) {}
        /* os informes não vieram (rede, sessão) e a conversa já está na tela: fica como estava */
        if ((!ji || ji.ok !== true) && assinatura) { conta(); return; }
        noticias(cientes, function(fixas){
          if (pedido !== leitura) return;
          var todas = fixas.concat(((ji && ji.informes) || []).filter(recadoServe).map(doInforme), pedidos, recadoAniv());
          todas.sort(function(a, b){ return a.quando - b.quando; });
          urgentes(((ji && ji.informes) || []).filter(recadoServe));
          /* só refaz a conversa quando chegou ou saiu recado: reler a cada 3 minutos não pode redigitar tudo */
          var ass = lang() + '|' + eu() + '|' + todas.map(function(m){ return m.id + (m.ciente ? '+' : ''); }).join(',');
          if (ass === assinatura) { conta(); return; }
          assinatura = ass; msgs = todas; conta(); conversa();
        });
    }

    /* O MURAL NÃO SAI MAIS DA TELA (Pedro, 16/11/2026). As secretárias reclamaram que os professores não viam os
       informes: quem tinha apertado o "—" (minimizar, 06/10) ou o "✕" (tirar da tela, 06/10) ficava sem o mural até
       achar o "Ver as novidades" no menu do próprio nome. Os dois botões saíram, e a escolha antiga gravada no aparelho
       é apagada. No computador a coluna fica sempre aberta, à direita. No celular a coluna continua sendo painel (não
       cabe ao lado), mas a bolinha 📣 fica sempre no canto e o painel abre sozinho na entrada quando há recado sem ler. */
    var LARGO = window.matchMedia ? window.matchMedia('(min-width: 1181px)') : { matches: true };
    /* na home nova (html.fk-novo, só a direção até janeiro) a Central é o sino flutuante em qualquer largura */
    /* desde 04/12/2026 (html.hub-sino, todos): a coluna saiu; a Central é sempre o painel, aberto pelo sino do banner */
    function largoFixo(){ var h = document.documentElement.classList; return LARGO.matches && !h.contains('fk-novo') && !h.contains('hub-sino'); }
    try { localStorage.removeItem('fisk_buddy_recolhido'); localStorage.removeItem('fisk_buddy_fora'); } catch(e) {}
    document.body.classList.remove('bd-recolhido', 'bd-fora');
    function abre(sim){
      if (largoFixo()) return;
      document.body.classList.toggle('av-aberto', !!sim); fundo.hidden = !sim;
    }
    sino.addEventListener('click', function(){ abre(!document.body.classList.contains('av-aberto')); });
    function chama(){ abre(true); }
    /* o item do menu do professor: o menu nasce no login, então espera por ele */
    function noMenu(){
      var menu = document.querySelector('.fisk-user-menu'); if (!menu) return false;
      var it = menu.querySelector('.fu-buddy');
      if (!it) {
        it = document.createElement('button'); it.type = 'button'; it.className = 'fu-item fu-buddy';
        var ref = menu.querySelector('.fu-csl');
        if (ref) menu.insertBefore(it, ref); else menu.appendChild(it);
        it.addEventListener('click', function(){ chama(); document.body.click(); });
      }
      it.innerHTML = '📣 ' + esc(tx('falar')) + '<span class="fu-n fu-n2" hidden></span>';
      noNome();
      return true;
    }
    fundo.addEventListener('click', function(){ abre(false); });
    /* o ✕ do cabeçalho e o arrastar para a direita fecham o painel (Pedro, 29/11/2026: no celular a Central cobre quase
       a tela e era difícil acertar fora dela) */
    (function(){
      var x = document.getElementById('bdFecha'); if (x) x.addEventListener('click', function(){ abre(false); });
      var av = document.getElementById('avisos'); if (!av) return;
      var x0 = null, y0 = 0;
      av.addEventListener('touchstart', function(e){ if (largoFixo() || e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      av.addEventListener('touchend', function(e){
        if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); x0 = null;
        if (dx > 80 && dx > dy * 1.5) abre(false);
      }, { passive: true });
    })();
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !largoFixo()) abre(false); });

    /* O CAFEZINHO DA ENTRADA (Pedro, 04/11/2026): uma das quatro xícaras, sorteada a cada entrada e nunca a mesma da vez
       anterior (hub_xicara no aparelho), e as frases no idioma do Hub, a primeira fixa e as outras em ordem sorteada.
       Devolve a função que para o giro das frases. */
    var HUB_BALAO = 'assets/fisk-logo-balao-360.png';
    var HUB_XICARAS = [
      /* 1. caneca vermelha com pires */
      '<svg width="200" height="190" viewBox="0 0 200 190"><g class="vapor"><path d="M78 62 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M100 62 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M122 62 q-10 -14 0 -28 q10 -14 0 -28"/></g>' +
      '<ellipse cx="100" cy="172" rx="82" ry="12" fill="#eef1f5"/><ellipse cx="100" cy="166" rx="74" ry="11" fill="#fff" stroke="#d6dde5" stroke-width="2"/><g class="balanca">' +
      '<path d="M150 96 q34 0 34 26 q0 26 -38 28" fill="none" stroke="#c4161c" stroke-width="12" stroke-linecap="round"/><path d="M44 74 h112 v62 q0 30 -30 30 h-52 q-30 0 -30 -30z" fill="#d81f26"/>' +
      '<path d="M52 80 v52 q0 14 8 20" fill="none" stroke="#ff6b70" stroke-width="5" stroke-linecap="round" opacity=".55"/><ellipse cx="100" cy="74" rx="56" ry="9" fill="#b3141a"/>' +
      '<ellipse cx="100" cy="75" rx="50" ry="6" fill="#6b3a1f"/><image href="' + HUB_BALAO + '" x="64" y="96" width="72" height="36"/></g></svg>',
      /* 2. xícara de porcelana */
      '<svg width="200" height="190" viewBox="0 0 200 190"><g class="vapor"><path d="M84 70 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M100 70 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M116 70 q-10 -14 0 -28 q10 -14 0 -28"/></g>' +
      '<ellipse cx="100" cy="166" rx="86" ry="14" fill="#fff" stroke="#d81f26" stroke-width="2.5"/><ellipse cx="100" cy="164" rx="40" ry="6" fill="#f1f3f6"/><g class="balanca">' +
      '<path d="M152 100 q30 -4 28 20 q-2 20 -34 22" fill="none" stroke="#dfe4ea" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M40 82 h120 q-2 50 -26 70 q-8 8 -22 8 h-24 q-14 0 -22 -8 q-24 -20 -26 -70z" fill="#fff" stroke="#dfe4ea" stroke-width="2.5"/><path d="M44 92 h112" stroke="#d81f26" stroke-width="3"/>' +
      '<ellipse cx="100" cy="82" rx="60" ry="9" fill="#fff" stroke="#d81f26" stroke-width="2.5"/><ellipse cx="100" cy="83" rx="54" ry="6" fill="#7a4626"/>' +
      '<image href="' + HUB_BALAO + '" x="70" y="104" width="60" height="30"/></g></svg>',
      /* 3. copo para viagem */
      '<svg width="200" height="200" viewBox="0 0 200 200"><g class="vapor"><path d="M92 40 q-10 -12 0 -24 q10 -12 0 -24"/><path d="M110 40 q-10 -12 0 -24 q10 -12 0 -24"/></g>' +
      '<ellipse cx="100" cy="188" rx="46" ry="7" fill="#eef1f5"/><g class="balanca"><path d="M58 62 h84 l-10 120 q-1 6 -7 6 h-50 q-6 0 -7 -6z" fill="#fff" stroke="#dfe4ea" stroke-width="2.5"/>' +
      '<path d="M62 100 h76 l-4 46 h-68z" fill="#d81f26"/><path d="M52 48 h96 q4 0 4 4 v8 q0 4 -4 4 h-96 q-4 0 -4 -4 v-8 q0 -4 4 -4z" fill="#2b4d70"/>' +
      '<path d="M66 40 h68 q6 0 8 8 h-84 q2 -8 8 -8z" fill="#3d6b93"/><rect x="108" y="42" width="14" height="4" rx="2" fill="#1d3349"/>' +
      '<image href="' + HUB_BALAO + '" x="70" y="106" width="60" height="30"/></g></svg>',
      /* 4. vista de cima, com o coração de espuma girando */
      '<svg width="220" height="250" viewBox="0 0 220 250"><circle cx="110" cy="110" r="96" fill="#fff" stroke="#dfe4ea" stroke-width="3"/><circle cx="110" cy="110" r="80" fill="#f4f6f9"/>' +
      '<path d="M182 92 q30 0 30 18 q0 18 -30 18" fill="none" stroke="#d81f26" stroke-width="12" stroke-linecap="round"/><circle cx="110" cy="110" r="66" fill="#d81f26"/>' +
      '<circle cx="110" cy="110" r="57" fill="#7a4626"/><circle cx="110" cy="110" r="57" fill="none" stroke="#a8693f" stroke-width="5"/><g class="gira">' +
      '<path d="M110 140 c-30 -18 -40 -34 -30 -46 c8 -10 22 -8 30 4 c8 -12 22 -14 30 -4 c10 12 0 28 -30 46z" fill="#f7e6d2"/>' +
      '<path d="M110 128 c-16 -10 -22 -20 -16 -26 c5 -5 12 -3 16 4 c4 -7 11 -9 16 -4 c6 6 0 16 -16 26z" fill="#e9caa6"/></g>' +
      '<image href="' + HUB_BALAO + '" x="74" y="212" width="72" height="36"/></svg>'
    ];
    var HUB_FRASES = {
      pt: ['☕ Passando um cafezinho…', '🎓 Preparando o seu Hub…', '📒 Abrindo o seu planner…', '🙋 Chamando a turma pelo nome…', '🧑‍🏫 Arrumando a sala de aula…',
           '📝 Separando as atividades de hoje…', '✏️ Apontando os lápis…', '📊 Atualizando o radar da turma…', '🔔 Conferindo os recados…', '🗓️ Virando a página da semana…'],
      en: ['☕ Brewing a fresh coffee…', '🎓 Getting your Hub ready…', '📒 Opening your planner…', '🙋 Calling the roll…', '🧑‍🏫 Tidying up the classroom…',
           '📝 Sorting out today’s activities…', '✏️ Sharpening the pencils…', '📊 Updating the class radar…', '🔔 Checking your messages…', '🗓️ Turning the week’s page…'],
      es: ['☕ Preparando un cafecito…', '🎓 Preparando tu Hub…', '📒 Abriendo tu planner…', '🙋 Pasando lista…', '🧑‍🏫 Ordenando el aula…',
           '📝 Separando las actividades de hoy…', '✏️ Afilando los lápices…', '📊 Actualizando el radar del grupo…', '🔔 Revisando los avisos…', '🗓️ Pasando la página de la semana…']
    };
    /* O CHOCOLATE QUENTE DE NATAL (25/11/2026, pedido do Pedro): de 01 a 25/12 a entrada é de Natal, para professores como
       para alunos e secretárias. Duas canecas que se revezam (hub_xicara_natal), noite verde com neve e frases de Natal.
       No dia 26 voltam as xícaras de sempre. A data é a do aparelho. */
    var HUB_NATAL = [
      /* 1. caneca vermelha de chocolate quente, com marshmallows e a bengala doce */
      '<svg width="200" height="200" viewBox="0 0 200 200"><g class="vapor"><path d="M80 58 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M104 58 q-10 -14 0 -28 q10 -14 0 -28"/></g>' +
      '<ellipse cx="100" cy="182" rx="70" ry="9" fill="rgba(0,0,0,.25)"/><g class="balanca">' +
      '<path d="M150 98 q34 0 34 26 q0 26 -38 28" fill="none" stroke="#a50f1f" stroke-width="12" stroke-linecap="round"/><path d="M44 72 h112 v66 q0 32 -30 32 h-52 q-30 0 -30 -32z" fill="#d81f26"/>' +
      '<path d="M44 104 h112 v14 h-112z" fill="#fff"/><path d="M58 111 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5" fill="none" stroke="#1f8a4c" stroke-width="3"/>' +
      '<ellipse cx="100" cy="72" rx="56" ry="9" fill="#a50f1f"/><ellipse cx="100" cy="73" rx="50" ry="6" fill="#5a3218"/>' +
      '<rect x="74" y="62" width="14" height="12" rx="3" fill="#fff"/><rect x="92" y="60" width="14" height="12" rx="3" fill="#fbeff0"/><rect x="108" y="64" width="12" height="10" rx="3" fill="#fff"/>' +
      '<path d="M124 76 v-50 q0 -14 12 -14 q12 0 12 12" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M124 76 v-50 q0 -14 12 -14 q12 0 12 12" fill="none" stroke="#e0303a" stroke-width="8" stroke-linecap="round" stroke-dasharray="7 7"/>' +
      '<image href="' + HUB_BALAO + '" x="66" y="128" width="68" height="34"/></g></svg>',
      /* 2. caneca verde com o gorro do Papai Noel */
      '<svg width="200" height="210" viewBox="0 0 200 210"><g class="vapor"><path d="M70 74 q-10 -14 0 -28 q10 -14 0 -28"/><path d="M92 74 q-10 -14 0 -28 q10 -14 0 -28"/></g>' +
      '<ellipse cx="100" cy="194" rx="70" ry="9" fill="rgba(0,0,0,.25)"/><g class="balanca">' +
      '<path d="M150 112 q34 0 34 26 q0 26 -38 28" fill="none" stroke="#146b3a" stroke-width="12" stroke-linecap="round"/><path d="M44 86 h112 v64 q0 32 -30 32 h-52 q-30 0 -30 -32z" fill="#1f8a4c"/>' +
      '<g fill="#fff" opacity=".85"><circle cx="62" cy="120" r="3"/><circle cx="138" cy="112" r="3"/><circle cx="70" cy="158" r="2.5"/><circle cx="132" cy="160" r="2.5"/></g>' +
      '<path d="M96 74 q22 -46 66 -40 q-6 18 -22 40z" fill="#d81f26"/><circle cx="162" cy="34" r="10" fill="#fff"/>' +
      '<rect x="40" y="70" width="120" height="18" rx="9" fill="#fff"/>' +
      '<image href="' + HUB_BALAO + '" x="66" y="122" width="68" height="34"/></g></svg>'
    ];
    var HUB_FRASES_NATAL = {
      pt: ['☕ Preparando um chocolate quente…', '🎄 Enfeitando a sala de aula…', '🎁 Embrulhando os presentes da turma…', '⭐ Colocando a estrela no topo…', '🔔 Tocando os sininhos…',
           '🍪 Assando os biscoitos de Natal…', '✨ Acendendo o pisca-pisca…', '❄️ Espalhando neve pelo Hub…', '🦌 Chamando as renas para a aula…', '💌 Escrevendo os cartões de boas festas…'],
      en: ['☕ Making a hot chocolate…', '🎄 Decorating the classroom…', '🎁 Wrapping the class presents…', '⭐ Putting the star on top…', '🔔 Ringing the jingle bells…',
           '🍪 Baking the Christmas cookies…', '✨ Turning on the fairy lights…', '❄️ Letting it snow on the Hub…', '🦌 Calling the reindeer to class…', '💌 Writing the holiday cards…'],
      es: ['☕ Preparando un chocolate caliente…', '🎄 Decorando el aula…', '🎁 Envolviendo los regalos del grupo…', '⭐ Poniendo la estrella arriba…', '🔔 Tocando las campanitas…',
           '🍪 Horneando las galletas de Navidad…', '✨ Encendiendo las lucecitas…', '❄️ Haciendo nevar en el Hub…', '🦌 Llamando a los renos a clase…', '💌 Escribiendo las tarjetas de fiestas…']
    };
    function hubNatal(){ var d = new Date(), md = ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); return md >= '12-01' && md <= '12-25'; }
    function hubCafezinho(){
      var cx = $$('hubXicara'), fr = $$('hubEnFrase'); if (!cx || !fr) return function(){};
      var natal = hubNatal(), XIC = natal ? HUB_NATAL : HUB_XICARAS, CHAVE = natal ? 'hub_xicara_natal' : 'hub_xicara';
      var ov = $$('hubEntrando'), neve = $$('hubNeve');
      if (ov) ov.classList.toggle('natal', natal);
      if (neve) { var h = ''; if (natal) for (var q = 0; q < 28; q++) h += '<i style="left:' + Math.round(Math.random() * 100) + '%;animation-delay:' + (-Math.random() * 5).toFixed(1) + 's;animation-duration:' + (4 + Math.random() * 3).toFixed(1) + 's"></i>'; neve.innerHTML = h; }
      var ult = -1; try { ult = Number(localStorage.getItem(CHAVE)); } catch (e) {}
      var n = Math.floor(Math.random() * (XIC.length - 1)); if (n >= ult && ult >= 0) n++;
      if (n >= XIC.length) n = 0;
      try { localStorage.setItem(CHAVE, String(n)); } catch (e) {}
      cx.innerHTML = XIC[n];
      var l = 'pt'; try { l = (typeof fiskIdioma === 'function' ? fiskIdioma() : localStorage.getItem('fisk_lang')) || 'pt'; } catch (e) {}
      var FF = natal ? HUB_FRASES_NATAL : HUB_FRASES, F = FF[l] || FF.pt, resto = F.slice(1).sort(function(){ return Math.random() - .5; }), k = 0;
      fr.textContent = F[0]; fr.classList.remove('sai');
      var giro = setInterval(function(){
        fr.classList.add('sai');
        setTimeout(function(){ fr.textContent = resto[k++ % resto.length]; fr.classList.remove('sai'); }, 450);
      }, 3200);
      return function(){ clearInterval(giro); };
    }
    function liga(){
      var s = sess(); if (!s || !s.token) { cx.hidden = true; sino.hidden = true; return; }
      cx.hidden = false; sino.hidden = false;
      /* entra de uma vez (Pedro, 23/10/2026): a home espera o mural (recados, quem veio à tutoria, aniversariantes)
         antes de aparecer, em vez de ir montando os cards na frente do professor. Teto de 12 s. */
      var ov = $$('hubEntrando');
      if (ov && temMuralGuardado()) eqCampanha();   /* volta de uma ferramenta: o mural guardado aparece na hora, sem cortina */
      else if (ov) {
        ov.hidden = false;
        var paraCafe = hubCafezinho();
        var some = function(){ if (ov.hidden) return; ov.hidden = true; paraCafe(); document.removeEventListener('hub-mural-pronto', some); eqCampanha(); };
        document.addEventListener('hub-mural-pronto', some);
        setTimeout(some, 12000);
      }
      carrega();
      var n = 0, t = setInterval(function(){ if (noMenu() || ++n > 20) clearInterval(t); }, 300);
      /* O BUDDY AUXILIAR, em piloto (06/10/2026): só quem está no piloto ganha o atalho no menu do nome. A resposta vem
         do profHome ou do cache de 30 min da bolinha; só sem os dois é que pergunta ao servidor. */
      var bg = fiskCacheLe(FISK_BUDDY_INFO_CHAVE, FISK_CACHE_30MIN);
      (bg && bg.info ? Promise.resolve(bg.info) : profHome().then(function(r){ return (r && r.buddy) ? r.buddy : post({ action: 'buddyInfo' }); })).then(function(j){
        if (!j || !j.piloto) return;
        var k = 0, t2 = setInterval(function(){
          var menu = document.querySelector('.fisk-user-menu');
          if (!menu) { if (++k > 20) clearInterval(t2); return; }
          clearInterval(t2);
          if (menu.querySelector('.fu-buddy-ia')) return;
          var a = document.createElement('a'); a.className = 'fu-item fu-buddy-ia'; a.href = 'buddy.html';
          a.innerHTML = '<img alt="" src="https://portalfisk.com.br/assets/icons/buddy.png" style="width:20px;height:20px;border-radius:50%;vertical-align:-4px;margin-right:.35rem;object-fit:cover">Perguntar ao Buddy';
          var ref = menu.querySelector('.fu-csl'); if (ref) menu.insertBefore(a, ref); else menu.appendChild(a);
        }, 300);
      }).catch(function(){});
    }
    /* OS DADOS DA EQUIPE (Pedro, 24/10/2026): a cortina mora no portal (assets/equipe-cortina.js), a mesma da secretaria.
       É campanha: volta em toda entrada até o professor preencher. A direção vendo como alguém não é pesquisada. */
    function eqOpt(){ var s = sess() || {}; return { post: post, ler: 'equipeDadosLer', salvar: 'equipeDadosSalvar', conta: s.name || '' }; }   /* sem `festa`: a cortina solta o confete dela */
    function eqCampanha(){ var s = sess(); if (!s || !s.token || s.master || !window.FiskEquipe) return; FiskEquipe.inicia(eqOpt()); }
    (function eqMenu(){
      var k = 0, t = setInterval(function(){
        var menu = document.querySelector('.fisk-user-menu');
        if (!menu) { if (++k > 40) clearInterval(t); return; }
        clearInterval(t);
        if (menu.querySelector('.fu-eq')) return;
        var it = document.createElement('button'); it.type = 'button'; it.className = 'fu-item fu-eq'; it.textContent = '🪪 Meus dados';
        it.addEventListener('click', function(){ document.body.click(); if (window.FiskEquipe) FiskEquipe.abre(eqOpt()); });
        var ref = menu.querySelector('.fu-csl'); if (ref) menu.insertBefore(it, ref); else menu.appendChild(it);
      }, 300);
    })();
    window._avisosLiga = liga;
    if (document.body.classList.contains('prof-in')) liga();
    fiskPollVisivel(function(){ if (document.body.classList.contains('prof-in')) return carrega(true); }, 180000);
    var sel = $$('profActAs');
    if (sel) sel.addEventListener('change', function(){ setTimeout(carrega, 50); });
  })();

/* ═══ bloco 4 ═══ */
  /* ══ O PAINEL "A SUA CASA" ═══════════════════════════════════════════════
     O que o professor vê da campanha na home: a casa dele, quantos colegas
     estão nela (sem nome nenhum) e o que as turmas dele renderam.

     ⚠️ A PONTUAÇÃO DELE É POR ALUNO, e o texto diz isso em voz alta: o que
     conta para a casa é a MÉDIA por aluno elegível, não o total. Sem essa
     frase, o professor de turma grande acha que está perdendo e o de turma
     pequena acha que não adianta tentar — que é exatamente o contrário do
     desenho (ver `casasProfPontos_` no Casas.js).

     ⚠️ O FATOR DA MANA VEM DO `FiskMana`, carregado do Portal. Se ele não
     estiver lá, o painel mostra os Fisk Dólares em vez de inventar um 2,25
     local — uma segunda fonte do valor de um Fisk Dólar é como as duas
     acabam discordando. */
  /* O PAINEL DA CASA no topo da home (colegas, taça, placar) estava DESLIGADO desde 19/09/2026 e saiu do código em
     31/10/2026 (auditoria de 30/10, B8); o git guarda (commit 7a9ef94). A casa continua vestindo a faixa (kit) e no menu. */

/* ═══ bloco 5 ═══ */
  /* A CERIMÔNIA DE SELEÇÃO SAI SOZINHA DA HOME quando a campanha vence.
     A data é a mesma do `CAMPANHA_ATE` no assets/hogwarts.js do Portal, e as
     duas precisam contar a mesma história: card aqui depois de a campanha
     acabar seria convite para uma festa que já terminou.
     A PÁGINA continua de pé, e é de propósito: quem já tem casa volta a ela
     pelo endereço direto, e a casa de ninguém é apagada. */
  (function(){
    var ATE = '2026-10-10';
    var hoje = new Date().toISOString().slice(0,10);
    if (hoje > ATE) {
      var c = document.getElementById('card-hogwarts');
      if (c && c.parentNode) c.parentNode.removeChild(c);
      var pn = document.getElementById('hwProf');
      if (pn && pn.parentNode) pn.parentNode.removeChild(pn);
    }
  })();

/* ═══ bloco 6 ═══ */
/* conta os cliques nos cards neste aparelho e mostra os três mais usados no topo */
(function () {
  var K = 'hub:uso:v1', BOX = document.getElementById('maisUsadas');
  function le() { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } }
  function grava(u) { try { localStorage.setItem(K, JSON.stringify(u)); } catch (e) {} }
  document.addEventListener('click', function (ev) {
    var c = ev.target.closest && ev.target.closest('main.grid a.card');
    if (!c) return;
    var h = c.getAttribute('href'), t = (c.querySelector('h2') || {}).textContent;
    if (!h || !t) return;
    var u = le(); u[h] = { n: ((u[h] || {}).n || 0) + 1, t: t.trim(), q: Date.now() }; grava(u);
  });
  /* SEMPRE TRÊS (Pedro, 06/10/2026). Entram as mais clicadas neste aparelho; enquanto o professor não tiver três,
     a faixa completa com as de sala de aula, nesta ordem. O nome do atalho é o do card de AGORA (o guardado
     envelhece quando o card muda de nome), e card escondido para este professor não entra. */
  var PADRAO = ['a.card-turmahoje', 'a.card-conversation', 'a.card-termo', 'a.card-boletim'];   /* os portais viraram um card de três botões (04/12/2026) */
  function pinta() {
    if (!BOX) return;
    var u = le(), vistos = {}, lista = [];
    function entra(card) {
      if (!card || card.offsetParent === null || lista.length >= 3) return;
      var h = card.getAttribute('href'), t = ((card.querySelector('h2') || {}).textContent || '').trim();
      if (!h || !t || vistos[h]) return;
      vistos[h] = true; lista.push({ h: h, t: t });
    }
    Object.keys(u).map(function (h) { return { h: h, n: u[h].n || 0, q: u[h].q || 0 }; })
      .filter(function (x) { return x.n >= 1; })
      .sort(function (a, b) { return b.n - a.n || b.q - a.q; })
      .forEach(function (x) { entra(document.querySelector('main.grid a.card[href="' + x.h.replace(/"/g, '\\"') + '"]')); });
    PADRAO.forEach(function (sel) { entra(document.querySelector('main.grid ' + sel)); });
    if (!lista.length) { BOX.hidden = true; return; }
    BOX.hidden = false;
    var l = typeof fiskIdioma === 'function' ? fiskIdioma() : 'pt';
    var rot = { pt: 'Ferramentas mais usadas por você', en: 'Your most used tools', es: 'Tus herramientas más usadas' }[l] || 'Your most used tools';
    BOX.innerHTML = '<span class="mu-rot">' + rot + '</span>' + lista.map(function (x) {
      return '<a class="mu-chip" href="' + x.h.replace(/"/g, '&quot;') + '">' + x.t.replace(/[<>&]/g, '') + '</a>';
    }).join('');
  }
  window.pintaMaisUsadas = pinta;
  setTimeout(pinta, 400);   /* depois de a sessão decidir quais cards aparecem */
})();

/* ═══ bloco 6b ═══ */
/* O CALENDÁRIO DA EQUIPE NA HOME (01/12/2026): abre e fecha; a página (calendario-equipe.html?embed=1) só carrega
   quando a seção abre, e a escolha fica no aparelho, por conta. Nasce fechada: a Minha semana vem primeiro. */
(function () {
  var sec = document.getElementById('calEqHome'), bt = document.getElementById('calEqBtn'), corpo = document.getElementById('calEqCorpo');
  if (!sec) return;
  var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
  if (!s || !s.token) return;
  /* SÓ O LEONARDO ENTRE OS PROFESSORES (Pedro, 03/12/2026): a direção vê; dos professores, só quem está em CALEQ_PROFS.
     A mesma lista mora no calendario-equipe.html e no servidor (CalendarioEquipe.js), que é quem trava de verdade. */
  var CALEQ_PROFS = ['LEONARDO', 'JULIO (SEC)', 'GUSTAVO', 'PEDRO (DIREÇÃO)', 'DAVI', 'NATÁLIA (DIREÇÃO)', 'RITA (DIREÇÃO)', 'MATHEUS LUZ (DIREÇÃO)']   /* + a direção (DIRETORES do servidor): quem dela entra pelo login comum não leva marca de direção na sessão */;
  function nC(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  if (!s.master && !s.director && !CALEQ_PROFS.some(function (n) { return nC(n) === nC(s.name); })) return;
  sec.hidden = false;
  var CH = 'hub:caleq:' + String(s.name || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  function abre(sim) {
    try { localStorage.setItem(CH, sim ? '1' : '0'); } catch (e) {}
    if (sim && !corpo.querySelector('iframe')) {
      var f = document.createElement('iframe');
      f.src = 'calendario-equipe.html?embed=1'; f.title = 'Calendário da equipe'; f.style.height = '640px';
      window.addEventListener('message', function (ev) {
        if (ev.origin !== location.origin || !ev.data || !ev.data.fiskCalEqAltura || ev.source !== f.contentWindow) return;
        f.style.height = Math.min(Math.max(420, ev.data.fiskCalEqAltura), Math.round(window.innerHeight * 0.9)) + 'px';
      });
      corpo.insertBefore(f, corpo.firstChild);
    }
    bt.setAttribute('aria-expanded', sim ? 'true' : 'false'); corpo.hidden = !sim;
  }
  bt.addEventListener('click', function () { abre(corpo.hidden); });
  var g = null; try { g = localStorage.getItem(CH); } catch (e) {}
  if (g === '1') abre(true);
})();

/* ═══ bloco 7 ═══ */
/* A MINHA SEMANA SAIU DA HOME (Pedro, 03/12/2026: "para os professores, tire o Minha semana; pode tirar para todos").
   Ela fazia mais do que mostrar a semana: ao abrir, gravava as turmas do professor no aparelho (cal:turmas:<NOME>), e
   disso vivem a "Sua próxima aula", a Central de Informes, a escola pela aula e a busca. Sem a seção, a home faz essa
   mesma leitura por trás (a de calendario.html, carregaTurmas), um pouco depois de abrir, e avisa a próxima aula. */
(function () {
  var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
  if (!s || !s.token || typeof fiskHorarioDaTurma !== 'function' || typeof FISK_HUB_EP === 'undefined') return;
  function nP(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function linha1(t) { return String(t || '').split('\n')[0].trim(); }
  function como() { if (!s.master) return null; try { return JSON.parse(localStorage.getItem('fisk_actas') || 'null'); } catch (e) { return null; } }
  var c = como(), nome = (c && c.name) || s.name || '', esc = (c && c.name) ? c.escolas : s.escolas;
  var escolas = (Array.isArray(esc) ? esc : String(esc || '').split(/[,;]/)).map(function (x) { return String(x).trim(); }).filter(Boolean);
  if (!nome || !escolas.length) return;
  function get(p) {
    p.token = s.token;
    return fiskFetch(FISK_HUB_EP + '?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'))
      .then(function (j) { if (j && (j.erro || j.error)) throw new Error(j.erro || j.error); return j; });
  }
  setTimeout(function () {
    Promise.all(escolas.map(function (escola) {
      return get({ action: 'card', fn: 'profs', escola: escola }).then(function (j) {
        var profs = j.profs || [];
        var aba = profs.find(function (p) { return nP(p) === nP(nome); }) || profs.find(function (p) { return nP(p).indexOf(nP(nome).split(' ')[0]) === 0; });
        if (!aba) return [];
        return get({ action: 'panoramaProf', escola: escola, prof: aba }).then(function (pj) {
          var alunos = (pj.alunos || []).filter(function (a) { return a && a.nome && !a.saiu; });
          return (pj.turmas || []).map(function (t) {
            return { escola: escola, prof: aba, linha: t.linhaTitulo, titulo: linha1(t.turma), tituloInteiro: t.turma,
                     alunos: alunos.filter(function (a) { return a.turma === t.turma; }), h: fiskHorarioDaTurma(t.turma) };
          });
        });
      }).catch(function () { return null; });   /* falhou: fica o que já estava guardado */
    })).then(function (ls) {
      if (ls.some(function (l) { return l === null; })) return;
      var todas = [].concat.apply([], ls), k = 'cal:turmas:' + nP(nome);
      try { localStorage.setItem(k, JSON.stringify({ t: todas.filter(function (t) { return t.h; }), s: todas.filter(function (t) { return !t.h; }) })); } catch (e) { return; }
      try { window.dispatchEvent(new StorageEvent('storage', { key: k })); } catch (e) {}   /* a "Sua próxima aula" redesenha */
    });
  }, 2500);
})();

/* ═══ bloco 8 ═══ */
/* SUA PRÓXIMA AULA (26/10/2026): ver o comentário no HTML. Redesenha a cada minuto e quando a Minha semana (que mora
   num iframe desta mesma página) grava as turmas de novo. */
(function () {
  var el = document.getElementById('proxAula'); if (!el) return;
  /* no idioma do Hub (Pedro, 27/10/2026); o nome da ferramenta é o mesmo do card: Minha aula, My Class, Mi clase */
  var TXT = { pt: { prox: 'Sua próxima aula', agora: 'Em aula agora', ate: 'até', as: 'às', em: 'em', alunos: 'alunos', depois: 'depois mais N hoje', abrir: 'Abrir na Minha aula', atencao: 'em atenção' },
              en: { prox: 'Your next class', agora: 'In class now', ate: 'until', as: 'at', em: 'in', alunos: 'students', depois: 'N more later today', abrir: 'Open in My Class', atencao: 'need attention' },
              es: { prox: 'Tu próxima clase', agora: 'En clase ahora', ate: 'hasta las', as: 'a las', em: 'en', alunos: 'alumnos', depois: 'después N más hoy', abrir: 'Abrir en Mi clase', atencao: 'en atención' } };
  function idioma() { try { return typeof fiskIdioma === 'function' ? fiskIdioma() : 'pt'; } catch (e) { return 'pt'; } }
  function sess() { try { return JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) { return null; } }
  function nP(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function eu(s) { if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) return a.name; } catch (e) {} } return s.name || ''; }
  function hm(m) { return Math.floor(m / 60) + 'h' + (m % 60 ? ('0' + (m % 60)).slice(-2) : ''); }
  function curto(t) {
    var p = String(t || '').split('\n')[0].split(/\s+[-–]\s+|\s+[-–]|[-–]\s+/).filter(function (x) {
      return x && !/\d{1,2}\s*[h:]\d{0,2}|\d[ªº°]|^\s*\d+\s*$|\b(seg|ter|qua|qui|sex|s[aá]b|dom)[a-z]*\b/i.test(x.replace(/\([^)]*\)/g, ''));
    });
    return p.join(' - ') || String(t || '').split('\n')[0];
  }
  function semAulaHoje(escolas) {
    var c = []; try { c = JSON.parse(localStorage.getItem('cal:semaula') || '[]'); } catch (e) {}
    var d = new Date(), hoje = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return c.some(function (x) { return x.i <= hoje && hoje <= x.f && (!x.u || !x.u.length || x.u.some(function (u) { return escolas.indexOf(u) > -1; })); });
  }
  /* QUANTOS ALUNOS DA PRÓXIMA AULA ESTÃO EM ATENÇÃO (Pedro, 29/11/2026): a mesma regra do selo vermelho da Minha aula
     (fiskRiscoAluno, no kit), sobre o que a pré-carga já guardou desta aula (FiskPreAula). Sem pré-carga, nada aparece:
     nenhuma leitura nova ao servidor. Só a direção até janeiro (fiskNovidades); a pré-carga não roda para a direção,
     então na prática o número aparece quando os professores ganharem o desenho novo. */
  function emAtencao(t) {
    try {
      if (typeof fiskNovidades !== 'function' || !fiskNovidades() || !window.FiskPreAula || typeof fiskRiscoAluno !== 'function') return 0;
      var g = FiskPreAula.le(t.escola, t.prof, t.linha); if (!g || !g.alunos || !g.dados) return 0;
      var d = new Date(), hoje = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      return g.alunos.filter(function (a) { return a && a.raf && fiskRiscoAluno(a, g.dados[a.raf] || {}, hoje).length; }).length;
    } catch (e) { return 0; }
  }
  function pinta() {
    var s = sess(); if (!s || !s.token) { el.hidden = true; return; }
    var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + nP(eu(s))) || 'null'); } catch (e) {}
    var turmas = (g && g.t) || [], escolas = String(s.escolas || '').split(/[,;]/).map(function (x) { return x.trim(); });
    if (!turmas.length || semAulaHoje(escolas)) { el.hidden = true; return; }
    var d = new Date(), wd = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
    var hoje = turmas.filter(function (t) { return t.h && t.h.dias.indexOf(wd) > -1 && t.h.fim > min; }).sort(function (a, b) { return a.h.ini - b.h.ini; });
    var t = hoje[0]; if (!t) { el.hidden = true; return; }
    var agora = t.h.ini <= min, falta = t.h.ini - min, T = TXT[idioma()] || TXT.pt;
    var quando = agora ? T.ate + ' ' + hm(t.h.fim) : T.as + ' ' + hm(t.h.ini) + (falta <= 180 ? ' (' + T.em + ' ' + (falta >= 60 ? Math.floor(falta / 60) + 'h' + (falta % 60 ? ('0' + (falta % 60)).slice(-2) : '') : falta + ' min') + ')' : '');
    el.className = 'prox-aula' + (agora ? ' agora' : '');
    el.href = 'turma-de-hoje.html#t=' + encodeURIComponent(t.escola + '|' + t.prof + '|' + t.linha);
    el.innerHTML = '<span class="ic" aria-hidden="true">' + (agora ? '🟢' : '🕒') + '</span><span class="tx"><small>' + (agora ? T.agora : T.prox) + '</small>' +
      '<b>' + fiskEsc(curto(t.titulo)) + ' ' + quando + '</b><span>' + (t.alunos || []).length + ' ' + T.alunos + (function () { var n = emAtencao(t); return n ? ' · <em class="pa-at">🚨 ' + n + ' ' + T.atencao + '</em>' : ''; })() + (hoje.length > 1 ? ' · ' + T.depois.replace('N', hoje.length - 1) : '') + '</span></span>' +
      '<span class="go"><span>' + T.abrir + '</span> →</span>';
    el.hidden = false;
  }
  window.pintaProxAula = pinta;
  pinta();
  setInterval(pinta, 60000);
  if (window.FiskPreAula) FiskPreAula.comecar();
  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('cal:') === 0) pinta(); });
})();

/* ═══ bloco 9 ═══ */
/* BOLETINS (27/10/2026): o card abre um menu com os três geradores, sem a página intermediária (boletins.html segue no
   ar para quem guardou o endereço). Ctrl/cmd/meio-clique continuam abrindo a página, como qualquer link. */
(function () {
  var card = document.querySelector('a.card-boletim'); if (!card) return;
  var OPCOES = [['👶', 'Kids e Teens', 'https://pedro-fisk.github.io/boletim-fisk/kids.html'], ['🎓', 'Jovens e Adultos', 'https://pedro-fisk.github.io/boletim-fisk/'],
                ['🇪🇸', 'Espanhol', 'https://pedro-fisk.github.io/boletim-fisk/espanhol.html']];
  /* O MENU FLUTUA NA PÁGINA (07/12/2026): dentro do card quadrado (overflow:hidden das prateleiras) ele era cortado, o
     Kids e Teens sumia em cima e os cliques não pegavam. Agora nasce no body, preso à posição do card, abre para baixo
     ou para cima conforme o espaço, e rola sozinho se a tela for baixa. */
  var menu = null;
  function fecha() { if (menu) { menu.remove(); menu = null; } window.removeEventListener('scroll', posiciona, true); window.removeEventListener('resize', posiciona); }
  function posiciona() {
    if (!menu) return;
    var r = card.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth, M = 8;
    var w = Math.min(Math.max(r.width, 230), vw - 2 * M);
    menu.style.width = w + 'px';
    menu.style.left = Math.max(M, Math.min(r.left + (r.width - w) / 2, vw - w - M)) + 'px';
    var baixo = vh - r.top - M, cima = r.bottom - M;
    menu.style.maxHeight = ''; var h = menu.scrollHeight;
    if (h <= baixo || baixo >= cima) { menu.style.top = Math.max(M, r.top) + 'px'; menu.style.bottom = ''; menu.style.maxHeight = (vh - Math.max(M, r.top) - M) + 'px'; }
    else { menu.style.top = ''; menu.style.bottom = Math.max(M, vh - r.bottom) + 'px'; menu.style.maxHeight = (Math.min(vh, r.bottom) - M) + 'px'; }
  }
  card.addEventListener('click', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    if (menu) { fecha(); return; }
    menu = document.createElement('div'); menu.className = 'bol-menu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = OPCOES.map(function (o) { return '<a role="menuitem" href="' + o[2] + '" target="_blank" rel="noopener"><span aria-hidden="true">' + o[0] + '</span>Boletim ' + o[1] + '</a>'; }).join('');
    menu.addEventListener('click', function (e) {
      if (!e.target.closest('a')) return;
      if (typeof fiskRegistrarUso === 'function') fiskRegistrarUso('Boletins', 'boletins');
      setTimeout(fecha, 50);
    });
    document.body.appendChild(menu);
    posiciona();
    window.addEventListener('scroll', posiciona, true); window.addEventListener('resize', posiciona);
  });
  document.addEventListener('click', function (ev) { if (menu && !ev.target.closest('a.card-boletim') && !ev.target.closest('.bol-menu')) fecha(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fecha(); });
})();

/* ═══ bloco 10 ═══ */
/* TODA FERRAMENTA EM OUTRA ABA (Pedro, 27/10/2026): os cards, as "mais usadas", a próxima aula, os jogos e o menu dos
   boletins abrem numa aba nova, e o Hub fica na de trás. Quem decide é este bloco, e não cada link: card novo, link que
   o script reescreve (o do Portal leva a identidade) e o que nasce depois (as mais usadas) entram sozinhos. Links para
   dentro da própria home (#) e os botões continuam onde estão. */
(function () {
  var SEL = 'main.grid a.card[href], main.grid a.portal-bt[href], #maisUsadas a[href], a#proxAula[href], #fwHub a[href], .bol-menu a[href]';
  function marca() {
    [].forEach.call(document.querySelectorAll(SEL), function (a) {
      var h = a.getAttribute('href') || '';
      if (!h || h.charAt(0) === '#' || /^javascript:/i.test(h) || a.target === '_blank') return;
      a.target = '_blank'; if (!/noopener/.test(a.rel || '')) a.rel = ((a.rel || '') + ' noopener').trim();
    });
  }
  marca();
  new MutationObserver(marca).observe(document.body, { childList: true, subtree: true });
})();


/* ═══ A LEITURA DA TURMA (02/01/2027) ═══
   O card só aparece para a direção vendo o Hub (master ou "ver como"). Para abrir aos professores, junto com a Fisk
   Library: LEITURA_SO_DIRECAO = false aqui, o mesmo na leitura-turma.html, E BIBL_PROF_ABERTO = true no backend
   (Biblioteca-leitura.js), que é quem barra de verdade. */
(function () {
  var LEITURA_SO_DIRECAO = true;
  function decide() {
    var c = document.querySelector('a.card-leitura'); if (!c) return;
    var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
    c.style.display = s && s.token && (s.master || s.viewingAs || !LEITURA_SO_DIRECAO) ? '' : 'none';
  }
  window.fiskLeituraCard = decide;
  decide();
})();

/* ═══ O FISK WRAPPED 2026 DO PROFESSOR (11/12/2026) ═══
   O card só aparece para a direção vendo o Hub (master ou "ver como") até o Pedro abrir a todos. Para abrir:
   WRAPPED_SO_DIRECAO = false aqui E WRAPPED_PROF.aberto = true no backend (WrappedProf.js), senão o professor vê o
   card e a página diz "ainda está sendo preparado". */
(function () {
  /* ABERTO A TODOS em 11/12/2026 (ok do Pedro) até WRAPPED_ATE, menos quem está em WRAPPED_FORA (o backend recusa o
     mesmo: WRAPPED_PROF.ate e WRAPPED_PROF.fora). A direção vendo o Hub vê sempre. */
  var WRAPPED_SO_DIRECAO = false, WRAPPED_ATE = '2026-12-31', WRAPPED_FORA = ['maria luiza'];
  /* uma função, chamada aqui E pelo updateToolLinks: quem entra pela tela de login não recarrega a página, e o card
     ficava escondido até o F5 (Pedro no perfil do Claudinei, 11/12/2026) */
  function decide() {
    var c = document.querySelector('a.card-wrapped'); if (!c) return;
    var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
    var mostra = false;
    if (s && s.token) {
      var direcao = s.master || s.viewingAs;
      var nome = String(s.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
      var hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
      var fora = WRAPPED_FORA.some(function (f) { return nome === f || nome.indexOf(f + ' ') === 0; });
      mostra = !!direcao || !(WRAPPED_SO_DIRECAO || fora || hoje > WRAPPED_ATE);
    }
    c.style.display = mostra ? '' : 'none';
  }
  window.fiskWrappedCard = decide;
  decide();
})();


/* ═══ O CARTÃO DA CONVERSAÇÃO DA SEMANA NA HOME ═══
   ABRE A TODOS OS PROFESSORES EM 18/01/2027 (Pedro, 29/12/2026: "preciso que todas as atividades já estejam abertas a partir
   do dia 18 de janeiro, para os professores"), sozinho, pela data de Brasília (CONV_ABRE_EM). Até lá, só a direção (master ou
   "ver como") e os professores de CONV_LIBERADOS, pelo nome da sessão (o Leonardo entrou em 29/12/2026). Portão próprio,
   separado do informativo e das novidades (fiskNovidades). Para adiar ou antecipar, mude só a data. */
(function () {
  var CONV_ABRE_EM = Date.parse('2027-01-18T00:00:00-03:00'), CONV_LIBERADOS = ['LEONARDO'];
  /* antes das aulas de 2027 a data de hoje cai nas férias, sem atividade: o professor abre já em fevereiro (a direção tem
     a vitrine do backend, CSEM_VITRINE, com a mesma data) */
  var CONV_FEV_ATE = Date.parse('2027-01-27T00:00:00-03:00');
  var baixou = false;
  function nC(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  /* chamada aqui e pelo updateToolLinks: o login e o "ver como" não recarregam a página */
  function decide() {
    var c = document.querySelector('a.card-conv'); if (!c) return;
    var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
    var direcao = !!(s && s.token && (s.master || s.viewingAs));
    var mostra = !!(s && s.token) && (direcao || Date.now() >= CONV_ABRE_EM || CONV_LIBERADOS.some(function (n) { return nC(n) === nC(s.name); }));
    c.style.display = mostra ? '' : 'none';
    c.setAttribute('href', 'conversacao.html' + (mostra && !direcao && Date.now() < CONV_FEV_ATE ? '?mes=2027-02' : ''));
    /* a semana de conversação desce sozinha, em segundo plano, 20 s depois de a home abrir (fiskConvBaixarSemana, no kit) */
    if (mostra && !baixou) { baixou = true; setTimeout(function () { if (typeof fiskConvBaixarSemana === 'function') fiskConvBaixarSemana(); }, 20000); }
  }
  window.fiskConvCard = decide;
  decide();
})();


/* ═══ O INFORMATIVO DO MÊS NO TOPO DA HOME (Pedro, 26/11/2026) ═══
   O carrossel da TV (informativo-tv.html?embed=1) num bloco que abre e fecha como a Minha semana (aberto da primeira
   vez; a escolha fica por conta, hub:infv:<conta>). O iframe só nasce quando o bloco abre, e o PDF fica guardado no
   aparelho pela própria página. Sem informativo enviado, a página avisa (fiskInfv: 'vazio') e o bloco some.
   Até 18/01/2027 só a direção vê (master ou "ver como"); depois, todos os professores, junto com as outras novidades. */
(function () {
  var INFV_SO_DIRECAO = !(typeof FISK_NOVIDADES_TODOS !== 'undefined' && FISK_NOVIDADES_TODOS);   /* abre com as novidades, em 18/01/2027 (fisk-shared.js) */
  /* professores que já veem antes de abrir a todos, pelo nome da sessão (vazio: só a direção) */
  var INFV_LIBERADOS = [];
  var s = null; try { s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) {}
  if (!s || !s.token) return;
  var npI = function (v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); };
  var liberado = INFV_LIBERADOS.some(function (n) { return npI(s.name) === npI(n); });
  if (INFV_SO_DIRECAO && !s.master && !s.viewingAs && !liberado) return;
  /* e a TV do informativo abre sem internet: a página e o leitor ficam guardados (o PDF já desceu na tela de carregamento) */
  setTimeout(function () { if (typeof fiskGuardarPaginaOffline === 'function') fiskGuardarPaginaOffline('informativo-tv.html'); }, 25000);
  var sec = document.getElementById('infvHome'), bt = document.getElementById('infvBtn'), corpo = document.getElementById('infvCorpo');
  if (!sec || !bt || !corpo) return;
  sec.hidden = false;
  var CH = 'hub:infv:' + String(s.name || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  /* JÁ NA TELA DE CARREGAMENTO (Pedro, 26/11/2026): o PDF começa a descer agora, enquanto a caneca gira; o carrossel só
     nasce quando ele está guardado no aparelho, e então abre sem espera. Sem a escola pela aula (duas escolas e nenhuma
     aula hoje), o próprio carrossel pergunta. Sem informativo enviado, o bloco some antes de aparecer vazio. */
  var e0 = typeof fiskInfvEscolaDaAula === 'function' ? fiskInfvEscolaDaAula(s) : null;
  var pronto = (e0 && typeof fiskInfvObter === 'function') ? fiskInfvObter(e0.escola).then(function (j) { if (j && j.vazio) sec.hidden = true; return j; }, function () { return null; }) : Promise.resolve(null);
  /* abrir e fechar com movimento, como a Minha semana logo acima (Pedro, 27/11/2026: "um corte seco") */
  var _anima = null;
  /* A MINIATURA COM O BLOCO FECHADO (Pedro, 29/11/2026: "mesmo minimizado, possamos ver uma thumbnail do informe, passando
     os slides"): o mesmo carrossel, pequeno, no cabeçalho, sem barra (informativo-tv.html?mini=1). Só um carrossel por vez:
     abrir o bloco tira a miniatura, fechar põe de volta */
  var mini = document.getElementById('infvMini');
  function poeMini(sim) {
    if (!mini) return;
    if (!sim) { mini.hidden = true; mini.innerHTML = ''; return; }
    pronto.then(function (j) {
      if (j && j.vazio) return;
      if (!corpo.hidden && corpo.style.height !== '0px') return;   /* abriu enquanto esperava */
      if (mini.querySelector('iframe')) { mini.hidden = false; return; }
      var f = document.createElement('iframe');
      f.src = 'informativo-tv.html?embed=1&mini=1'; f.title = 'Informativo do mês (miniatura)'; f.tabIndex = -1;
      mini.appendChild(f); mini.hidden = false;
    });
  }
  function abre(sim, animar) {
    try { localStorage.setItem(CH, sim ? '1' : '0'); } catch (e) {}
    poeMini(!sim);
    if (sim && !corpo.querySelector('iframe')) {
      /* O PDF tem uns 23 MB e leva de 15 s em diante na primeira vez: sem isto o bloco abria vazio, só o título, e
         parecia que não tinha nada (Pedro, 26/11/2026: "Não apareceu"). Agora gira no tamanho do carrossel. */
      if (!corpo.querySelector('.infv-carrega')) corpo.innerHTML = '<div class="infv-carrega" role="status"><span class="infv-giro" aria-hidden="true"></span><span>Carregando o informativo do mês...</span></div>';
      pronto.then(function (j) {
        if (j && j.vazio) { sec.hidden = true; return; }
        if (corpo.querySelector('iframe') || bt.getAttribute('aria-expanded') !== 'true') return;
        corpo.innerHTML = '';
        var f = document.createElement('iframe');
        f.src = 'informativo-tv.html?embed=1'; f.title = 'Informativo do mês'; f.allow = 'fullscreen';
        corpo.appendChild(f);
      });
    }
    clearTimeout(_anima); corpo.classList.remove('anima'); corpo.style.height = ''; corpo.style.opacity = '';
    if (!animar) { bt.setAttribute('aria-expanded', sim ? 'true' : 'false'); corpo.hidden = !sim; return; }
    if (sim) {
      bt.setAttribute('aria-expanded', 'true'); corpo.hidden = false;
      var h = corpo.scrollHeight;
      corpo.style.height = '0px'; corpo.style.opacity = '0'; void corpo.offsetHeight;
      corpo.classList.add('anima'); corpo.style.height = h + 'px'; corpo.style.opacity = '1';
      _anima = setTimeout(function () { corpo.classList.remove('anima'); corpo.style.height = ''; corpo.style.opacity = ''; }, 420);
    } else {
      corpo.style.height = corpo.offsetHeight + 'px'; void corpo.offsetHeight;
      corpo.classList.add('anima'); corpo.style.height = '0px'; corpo.style.opacity = '0';
      _anima = setTimeout(function () { corpo.hidden = true; corpo.classList.remove('anima'); corpo.style.height = ''; corpo.style.opacity = ''; bt.setAttribute('aria-expanded', 'false'); }, 420);
    }
  }
  bt.addEventListener('click', function () { abre(corpo.hidden || corpo.style.height === '0px', true); });
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || !ev.data || ev.data.fiskInfv !== 'vazio') return;
    var f = corpo.querySelector('iframe'); if (f && ev.source === f.contentWindow) sec.hidden = true;
  });
  var guardado = null; try { guardado = localStorage.getItem(CH); } catch (e) {}
  abre(guardado !== '0');
})();


/* ═══ A HOME NOVA (Pedro, 29/11/2026), só a direção até janeiro (html.fk-novo) ═══
   · a Central de Informes sai da coluna da direita e vira o SINO 🔔 flutuante, no lugar da bolinha do Buddy, e abre
     por cima da página (o mesmo painel que o celular já usava); o "_" do cabeçalho fecha o painel de volta no sino;
   · o Buddy vira a ferramenta "Buddy Helper", na última prateleira, abrindo numa aba nova;
   · sem a coluna, as ferramentas ficam no centro, na disposição B (escolhida pelo Pedro entre quatro, 29/11/2026). */
(function () {
  if (!document.documentElement.classList.contains('fk-novo')) return;
  var b = document.body, esqEl = document.querySelector('.home-esq'), main = document.querySelector('main.grid.prats');
  if (!esqEl || !main) return;
  b.classList.add('hub-novo');
  var sino = document.getElementById('avSino');
  if (sino) { var ic = sino.querySelector('.ic'); if (ic) ic.textContent = '🔔'; sino.title = 'Central de Informes'; }
  /* o "_" fecha o painel (volta para o sino), em vez de minimizar a coluna que não existe mais */
  try { localStorage.removeItem('hub_central_min'); } catch (e) {}
  var av = document.getElementById('avisos'); if (av) av.classList.remove('minimizada');
  var cab = av && av.querySelector('.bd-cab');
  if (cab) cab.addEventListener('click', function (e) {
    if (!e.target.closest('#bdMin')) return;
    e.stopPropagation(); e.preventDefault();
    var f = document.getElementById('avFundo'); if (f) f.click();
  }, true);
  var bm = document.getElementById('bdMin'); if (bm) { bm.textContent = '_'; bm.title = 'Fechar (fica no sino)'; }

  /* A DISPOSIÇÃO ESCOLHIDA (Pedro, 29/11/2026): a B, "o agora em cima" (a próxima aula e o informativo no topo, as
     ferramentas embaixo). A faixa de teste com as outras três saiu. Os cards que mudam de prateleira na home nova:
     Enviar evidências vai para "Em aula" (é coisa da aula), e o RAF temporário para "Outras ferramentas". */
  b.classList.add('lay-b');
  function poeNa(card, prat, depois) {
    var c = document.querySelector('a.' + card), g = document.querySelector('#' + prat + ' .prat-grid'); if (!c || !g) return;
    var ref = depois && g.querySelector('a.' + depois);
    if (ref) g.insertBefore(c, ref.nextSibling); else g.appendChild(c);
  }
  /* logo depois do Centro de Estudos: na linha das ferramentas, antes dos quadros de quem veio e dos aniversariantes */
  poeNa('card-noticias', 'prat-em-aula', 'card-tutoria');
  poeNa('card-raftemp', 'prat-outras');
})();

/* A ORDEM DE "OUTRAS FERRAMENTAS" (Pedro, 05/12/2026): Answer Keys, Practice Test Grader, RAF temporário, Slide
   Studio, Buddy Helper e My Avatar, nesta ordem, no começo da prateleira; o que não está na lista fica depois. Vale para todos; na home
   nova (fk-novo) o RAF temporário já veio de Documentos pelo poeNa acima. */
(function () {
  var g = document.querySelector('#prat-outras .prat-grid'); if (!g) return;
  ['card-avatar', 'card-buddy-helper', 'card-slides', 'card-raftemp', 'card-corretor', 'card-answerkeys'].forEach(function (k) {
    var c = g.querySelector('a.' + k); if (c) g.insertBefore(c, g.firstChild);
  });
})();

/* O CARD DOS TRÊS PORTAIS (Pedro, 04/12/2026): no mouse os botões aparecem ao passar por cima (CSS); no toque, o primeiro
   toque no card mostra os botões e o segundo, num botão, abre. Tocar fora esconde. */
(function () {
  var c = document.getElementById('cardPortais'); if (!c) return;
  c.addEventListener('click', function (e) {
    if (e.target.closest('.portal-bt')) return;
    c.classList.toggle('abre');
  });
  c.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); c.classList.add('abre'); var b = c.querySelector('.portal-bt'); if (b) b.focus(); } });
  document.addEventListener('click', function (e) { if (!c.contains(e.target)) c.classList.remove('abre'); });
})();

/* O CALENDÁRIO DO CARTÃO PEDE A TURMA (05/12/2026): o clique numa aula, dentro do iframe, abre a janela aqui na home */
window.addEventListener('message', function (ev) {
  var d = ev.data; if (ev.origin !== location.origin || !d || typeof d.fiskAbreAula !== 'string') return;
  var f = document.querySelector('#calEqCorpo iframe'); if (!f || ev.source !== f.contentWindow) return;
  if (/^calendario\.html\?aula=1&/.test(d.fiskAbreAula)) fiskAbreAulaModal(d.fiskAbreAula);
});
