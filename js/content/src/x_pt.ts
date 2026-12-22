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
  c_injection: [METODOS],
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
};
export default s;
