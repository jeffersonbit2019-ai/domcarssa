export interface KnowledgeItem {
  keywords: string[];
  response: string;
}

export const agentKnowledge: KnowledgeItem[] = [
  {
    keywords: ['agendamento', 'agendar', 'marcar', 'como faço'],
    response: 'O agendamento é feito diretamente pelo formulário aqui no aplicativo. É necessário preencher corretamente todos os dados do atendimento para que possamos realizar a análise.'
  },
  {
    keywords: ['passo a passo', 'como funciona', 'fluxo', 'etapas'],
    response: 'Nosso processo funciona assim:\n1. Você preenche o agendamento no app.\n2. Avaliamos as informações enviadas.\n3. Os valores e o pagamento são tratados diretamente pelo nosso autoatendimento no WhatsApp.'
  },
  {
    keywords: ['orçamento', 'preço', 'valor', 'avaliação', 'quanto custa'],
    response: 'Após você enviar as informações pelo formulário de agendamento, realizamos uma avaliação e enviamos o orçamento final diretamente para o seu WhatsApp.'
  },
  {
    keywords: ['pagamento', 'pagar', 'pix', 'cartão', 'onde pago'],
    response: 'Os valores e o pagamento são realizados exclusivamente pelo autoatendimento do WhatsApp. Não realizamos cobranças fora desse fluxo oficial.'
  },
  {
    keywords: ['energia', 'eletricidade', 'tomada', 'bateria'],
    response: 'Não utilizamos energia elétrica do cliente. Todos os nossos equipamentos são 100% a bateria, garantindo total autonomia no atendimento.'
  },
  {
    keywords: ['água', 'abastecimento', 'reservatório', 'torneira', 'independente'],
    response: 'Nossa operação é 100% independente. Utilizamos equipamentos de lavagem portátil com reservatório próprio, garantindo autonomia total durante o atendimento.'
  },
  {
    keywords: ['espaço', 'local', 'vaga', 'garagem'],
    response: 'O local escolhido para o atendimento precisa ter espaço adequado para a execução do serviço com segurança e qualidade.'
  },
  {
    keywords: ['organização', 'organizado', 'objetos', 'limpar dentro', 'interior'],
    response: 'O interior do veículo deve estar organizado, sem excesso de objetos pessoais. Recomendamos retirar materiais de trabalho, documentos, bolsas e itens do dia a dia antes do início do serviço.'
  },
  {
    keywords: ['conferência', 'check-in', 'vistoria', 'inicial'],
    response: 'Antes de iniciar o serviço, realizamos uma conferência inicial do veículo junto com você para garantir a transparência e segurança do atendimento.'
  },
  {
    keywords: ['domicílio', 'onde atendem', 'casa', 'trabalho', 'local'],
    response: 'O serviço é realizado inteiramente no local de sua preferência (casa, trabalho, etc.), seguindo os critérios e condições informados no aplicativo.'
  },
  {
    keywords: ['whatsapp', 'contato', 'falar com humano'],
    response: 'O WhatsApp é nosso canal oficial para envio de avaliações, orçamentos e tratamento de valores/pagamentos. Você receberá nosso contato assim que finalizar o agendamento.'
  }
];

export const fallbackResponse = "Posso te ajudar com dúvidas sobre agendamento, critérios do serviço, avaliação, atendimento e valores/pagamento pelo WhatsApp. Se preferir, finalize seu agendamento para receber a avaliação pelo nosso autoatendimento.";

export const welcomeMessage = "Olá! Posso te ajudar com dúvidas sobre agendamento, critérios do serviço, avaliação, atendimento e valores/pagamento pelo WhatsApp.";

export const suggestions = [
  "Como funciona o agendamento?",
  "Como recebo o orçamento?",
  "O pagamento é feito onde?",
  "Precisa de água ou energia?",
  "Onde atendem?"
];
