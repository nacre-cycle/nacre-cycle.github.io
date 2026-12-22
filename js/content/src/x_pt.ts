// Fontes brasileiras (dezembro de 2026): só páginas abertas e lidas. Chave = identificador do artigo.
const CAD: [string, string] = [`Ministério da Saúde: Caderneta Brasileira da Gestante (2026)`, `https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-mulher/publicacoes/caderneta-brasileira-da-gestante.pdf`];
const CAL: [string, string] = [`Ministério da Saúde: Calendário de Vacinação`, `https://www.gov.br/saude/pt-br/vacinacao/calendario`];
const PEP: [string, string] = [`Ministério da Saúde: PEP, profilaxia pós-exposição ao HIV`, `https://www.gov.br/aids/pt-br/assuntos/prevencao-combinada/pep-profilaxia-pos-exposicao-ao-hiv`];
const COLO: [string, string] = [`Ministério da Saúde: Diretrizes para o rastreamento do câncer do colo do útero (2025)`, `https://www.cofen.gov.br/wp-content/uploads/2025/08/Rastreamento-Cancer-do-Colo-do-Utero.pdf`];
const METODOS: [string, string] = [`Ministério das Mulheres: métodos contraceptivos gratuitos no SUS (2026)`, `https://www.gov.br/mulheres/pt-br/central-de-conteudos/noticias/2026/setembro-defeso-eleitoral/conheca-os-metodos-contraceptivos-gratuitos-disponiveis-no-sus`];
const IMPLANTE: [string, string] = [`Ministério da Saúde: implante contraceptivo no SUS (2025)`, `https://www.gov.br/saude/pt-br/assuntos/noticias/2025/julho/implante-contraceptivo-mais-moderno-sera-oferecido-no-sus`];
const MINUTO: [string, string] = [`Ministério das Mulheres: Lei do Minuto Seguinte, direitos após violência sexual (2026)`, `https://www.gov.br/mulheres/pt-br/central-de-conteudos/noticias/2026/agosto-defeso-eleitoral/lei-do-minuto-seguinte-conheca-os-direitos-de-quem-sofre-violencia-sexual`];
const VIOLENCIA: [string, string] = [`Ministério da Saúde: atendimento em caso de violência sexual`, `https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-mulher/saude-sexual-e-reprodutiva/violencia-sexual`];
const L13718: [string, string] = [`Planalto: Lei 13.718/2018 (crimes contra a liberdade sexual)`, `https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13718.htm`];
const SAFERNET: [string, string] = [`SaferNet Brasil: canal de ajuda`, `https://new.safernet.org.br/helpline`];
const CAPS: [string, string] = [`Ministério da Saúde: Centros de Atenção Psicossocial (CAPS)`, `https://www.gov.br/saude/pt-br/composicao/saes/desmad/raps/caps`];
const CVV: [string, string] = [`Ministério da Saúde: prevenção do suicídio (CVV 188)`, `https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/suicidio-prevencao`];
const L180: [string, string] = [`Gov.br: Ligue 180, Central de Atendimento à Mulher`, `https://www.gov.br/pt-br/servicos/denunciar-e-buscar-ajuda-a-vitimas-de-violencia-contra-mulheres`];
const D100: [string, string] = [`Ministério dos Direitos Humanos: Disque 100 (2026)`, `https://www.gov.br/mdh/pt-br/assuntos/noticias/2026/defeso-eleitoral/julho/saiba-quando-e-como-acionar-o-disque-100`];
const EC: [string, string] = [`Ministério da Saúde: Anticoncepção de emergência, perguntas e respostas`, `https://www.cevs.rs.gov.br/upload/arquivos/201706/14120037-anticoncepcao-de-emergencia.pdf`];
const MAMA: [string, string] = [`INCA: detecção precoce do câncer de mama`, `https://www.gov.br/inca/pt-br/assuntos/gestor-e-profissional-de-saude/controle-do-cancer-de-mama/acoes/deteccao-precoce`];
const TST: [string, string] = [`Tribunal Superior do Trabalho: direitos das mães que trabalham`, `https://www.tst.jus.br/en/-/direito-garantido-maes-profissionais`];
const ECA: [string, string] = [`Planalto: Estatuto da Criança e do Adolescente, artigos 240 a 241-E`, `https://www.planalto.gov.br/ccivil_03/leis/l8069compilado.htm`];
const LUTO: [string, string] = [`Planalto: Lei 15.139/2025 (humanização do luto materno e parental)`, `https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15139.htm`];
const HUAP: [string, string] = [`Hospital Universitário Antônio Pedro (UFF): orientação ao luto perinatal e parental (2025)`, `https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-sudeste/huap-uff/saude/protocolos-assistenciais/cartilha-de-orientacao-ao-luto-perinatal-e-parental/cartilha-de-acolhimento-ao-obito-parental.pdf`];
const FERT: [string, string] = [`Femina (Febrasgo, 2020): avaliação da infertilidade`, `https://docs.bvsalud.org/biblioref/2020/06/1099674/femina-2020-485-311-315.pdf`];
const SBP: [string, string] = [`Sociedade Brasileira de Pediatria: puberdade precoce`, `https://www.sbp.com.br/pediatria-para-familias/doencas/puberdade-precoce/`];
const SBPM: [string, string] = [`Sociedade Brasileira de Pediatria: conhecendo o corpo das meninas na adolescência (2024)`, `https://www.sbp.com.br/pediatria-para-familias/medicina-do-adolescente/conhecendo-o-corpo-das-meninas-na-adolescencia/`];
const INJ: [string, string] = [`Ministério da Saúde: medicamentos do Programa Saúde da Mulher, injetáveis mensais e trimestral (2026)`, `https://www.gov.br/saude/pt-br/composicao/sectics/daf/cbaf/programa-saude-da-mulher/publicacoes/medicamentos-psm.pdf`];
const MPU: [string, string] = [`Agência Gov: medidas protetivas e Ligue 180 (2026)`, `https://agenciagov.ebc.com.br/noticias/202608/medidas-protetivas-o-que-sao-e-como-solicitar-em-casos-de-violencia-domestica-e-familiar`];

const s: Record<string, [string, string][]> = {
  smear: [COLO],
  hpv: [CAL, [`Ministério da Saúde: vacina contra o HPV de 15 a 19 anos (2026)`, `https://www.gov.br/saude/pt-br/assuntos/noticias/2026/junho/ministerio-da-saude-amplia-ate-dezembro-resgate-vacinal-contra-o-hpv-para-jovens-de-15-a-19-anos`]],
  sti: [PEP, [`Ministério da Saúde: diagnóstico do HIV`, `https://www.gov.br/aids/pt-br/assuntos/hiv-aids/diagnostico`], [`Ministério da Saúde: janela imunológica do HIV`, `https://www.gov.br/aids/pt-br/acesso-a-informacao/perguntas-frequentes/perguntas-frequentes-1`], [`Ministério da Saúde: autoteste de HIV`, `https://www.gov.br/aids/pt-br/assuntos/hiv-aids/autoteste-de-hiv`]],
  consent: [L13718, MINUTO, VIOLENCIA, SAFERNET],
  firsttime: [L13718, METODOS],
  firstgyn: [CAD, METODOS],
  pelvicexam: [[`Planalto: Lei 14.737/2023 (direito a acompanhante)`, `https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14737.htm`]],
  contraception: [METODOS],
  c_patchring: [METODOS],
  c_implant: [IMPLANTE, METODOS],
  c_copper: [METODOS],
  c_injection: [METODOS, INJ, [`Prefeitura de Jundiaí: protocolo de manejo de anticoncepcionais hormonais (2024)`, `https://jundiai.sp.gov.br/saude/wp-content/uploads/sites/17/2024/12/protocolo-de-manejo-de-anticoncepcionais-hormonais.pdf`], [`Planejamento Familiar, manual global (OMS e parceiros): injetáveis mensais`, `https://fphandbook.org/sites/default/files/legacy/remindersheets/Portuguese-Chapter5.pdf`], [`Planejamento Familiar, manual global (OMS e parceiros): injetáveis só de progestógeno`, `https://fphandbook.org/sites/default/files/legacy/remindersheets/Portuguese-Chapter4.pdf`]],
  c_condoms: [METODOS, PEP],
  c_sterile: [[`Planalto: Lei 9.263/1996 (planejamento familiar)`, `https://www.planalto.gov.br/ccivil_03/leis/l9263.htm`]],
  ec: [EC, METODOS],
  ivg: [[`Planalto: Código Penal, artigos 124 a 128`, `https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm`], [`Secretaria da Saúde da Bahia: aborto legal`, `https://www.ba.gov.br/saude/atencao-a-saude/servicoabortolegal`], VIOLENCIA, L180],
  miscarriage: [CAD],
  endometriosis: [[`Ministério da Saúde: endometriose, diagnóstico e tratamento pelo SUS`, `https://www.gov.br/saude/pt-br/assuntos/noticias/2023/marco/sera-que-eu-tenho-endometriose-saiba-como-diagnosticar-e-tratar-a-doenca-pelo-sus`]],
  breast: [MAMA],
  help: [CVV, L180, D100, SAFERNET],
  cystitis: [[`Secretaria da Saúde do Paraná: venda de antibióticos com receita`, `https://www.saude.pr.gov.br/sites/default/arquivos_restritos/files/documento/2020-05/orientacoesrdc_20201_antibioticos.pdf`]],
  pantypads: [[`Ministério da Saúde: Programa Dignidade Menstrual`, `https://www.gov.br/saude/pt-br/composicao/saps/dignidade-menstrual`]],
  work: [[`Senado Federal: PL 1249/2022, licença menstrual (em tramitação)`, `https://www25.senado.leg.br/web/atividade/materias/-/materia/171349`]],
  nightwork: [CAD, TST],
  bones: [[`Ministério da Saúde: protocolo clínico da osteoporose`, `https://www.gov.br/saude/pt-br/assuntos/pcdt/o/osteoporose`]],
  menomind: [CAPS, CVV],
  pmdd: [CVV],
  ivf: [[`Conselho Federal de Medicina: regras da reprodução assistida`, `https://portal.cfm.org.br/noticias/cfm-publica-atualizacao-das-regras-para-reproducao-assistida-no-brasil`]],
  postbody: [CAD],
  preg_weeks: [CAD, CAL, TST, [`Febrasgo (Femina, 2017): estreptococo do grupo B na gravidez`, `https://docs.bvsalud.org/biblioref/2020/02/1050725/femina-2017-454-224-226.pdf`]],
  preg_food: [CAD],
  preg_bag: [CAD],
  after_weeks: [CAD, CAL, [`Planalto: Lei 9.053/1995 (prazo do registro de nascimento)`, `https://www.planalto.gov.br/ccivil_03/Leis/L9053.htm`], [`Ministério da Saúde: quando fazer o teste do pezinho`, `https://www.gov.br/saude/pt-br/composicao/saes/triagem-neonatal/perguntas-frequentes-faq/quando-deve-ser-realizada-a-coleta-do-teste-do-pezinho`], [`Ministério da Saúde: dez passos para a alimentação de menores de 2 anos`, `https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-crianca/publicacoes/dez-passos-para-uma-alimentacao-saudavel-guia-alimentar-para-criancas-menores-de-dois-anos`]],
  puberty: [SBP, SBPM],
  bodychange: [CVV],
  eating: [CAPS, CVV],
  pcoslife: [CVV, [`Monash (MCHRI): a SOP tem um novo nome (2026, em português)`, `https://www.mchri.org.au/wp-content/uploads/2026/05/Portugeuse10-New-Things-1.pdf`]],
  heat: [[`Ministério da Saúde: calor`, `https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/c/calor`]],
  pillmeds: [[`Portal Afya: recomendações da Febrasgo sobre tirzepatida e anticoncepcionais orais (2025)`, `https://portal.afya.com.br/endocrinologia/tirzepatida-e-anticoncepcionais-orais-novas-recomendacoes`], [`AEMPS (Espanha): tirzepatida e contraceptivos orais (2026)`, `https://www.aemps.gob.es/informa/la-aemps-informa-sobre-la-actualizacion-de-las-recomendaciones-anticonceptivas-durante-el-tratamiento-con-tirzepatida/`]],
  transperiod: [CVV, [`Agência Gov: nome social de pessoas trans no SUS (2026)`, `https://agenciagov.ebc.com.br/noticias/202601/ministerio-da-saude-publica-orientacoes-para-garantir-o-uso-do-nome-social-e-a-seguranca-clinica-de-pessoas-trans-no-sus`]],
  neuro: [CVV],
  relation: [L180, D100, MPU, PEP, MINUTO],
  sexting: [SAFERNET, ECA, L13718, CVV],
  afterabort: [[`Planalto: Código Penal, artigos 124 a 128`, `https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm`], [`Conselho Federal de Medicina: atendimento e sigilo depois de um aborto (2004)`, `https://portal.cfm.org.br/noticias/ministerio-da-saude-orienta-medicos-a-socorrerem-vitimas-de-aborto/`], [`Superior Tribunal de Justiça: sigilo entre médico e paciente (2023)`, `https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2023/14032023-Sexta-Turma-tranca-acao-penal-por-aborto-ao-ver-quebra-de-sigilo-profissional-entre-medico-e-paciente.aspx`], [`Fiocruz: principais questões sobre aborto legal`, `https://portaldeboaspraticas.iff.fiocruz.br/atencao-mulher/principais-questoes-sobre-aborto-legal`], [`Universidade Federal de Uberlândia: protocolo de aborto legal`, `https://repositorio.ufu.br/bitstream/123456789/43667/1/AbortoLegalProtocolo.pdf`], CVV],
  afterloss: [HUAP, CVV],
  babyloss: [LUTO, HUAP, CVV],
  infertmind: [FERT, CVV],
  partnerpp: [[`Conass: sono seguro do bebê (2026)`, `https://www.conass.org.br/?p=56295`]],
  firstperioddad: [SBP],
  paths: [FERT, HUAP, SBP, CAD, D100, CVV],
  perte: [[`Planalto: CLT, artigo 395 (duas semanas de repouso pago)`, `https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm`], HUAP, [`Conselho Federal de Medicina: atendimento e sigilo depois de um aborto (2004)`, `https://portal.cfm.org.br/noticias/ministerio-da-saude-orienta-medicos-a-socorrerem-vitimas-de-aborto/`], CVV],
  premieres: [SBP, SBPM, D100],
  health: [[`Planejamento Familiar, manual global (OMS e parceiros): quem pode usar cada método`, `https://fphandbook.org/sites/default/files/legacy/remindersheets/Portuguese-AppendixD.pdf`], [`Prefeitura de São Paulo e Liga Brasileira de Epilepsia: métodos contraceptivos e epilepsia (2022)`, `https://drive.prefeitura.sp.gov.br/cidade/secretarias/upload/saude/Contracepcao_PMSP_5_4_2022.pdf`]],
};
export default s;
