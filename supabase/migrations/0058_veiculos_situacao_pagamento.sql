-- Situação do pagamento de cada solicitação (autorização) de locação de veículo
-- à locadora: em aberto, paga ou cancelada. Toda solicitação já existente
-- começa "em_aberto" — o usuário marca as que já foram pagas/canceladas na
-- aba Veículos.

alter table veiculos_locacao_solicitacoes
  add column if not exists situacao_pagamento text not null default 'em_aberto';

alter table veiculos_locacao_solicitacoes
  drop constraint if exists veiculos_locacao_situacao_pagamento_check;

alter table veiculos_locacao_solicitacoes
  add constraint veiculos_locacao_situacao_pagamento_check
  check (situacao_pagamento in ('em_aberto', 'pago', 'cancelada'));

create index if not exists idx_veiculos_locacao_situacao_pagamento
  on veiculos_locacao_solicitacoes(situacao_pagamento);
