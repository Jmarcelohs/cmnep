-- Data da autorização lançada manualmente (a que sai impressa no
-- requerimento interno). Fica nula por padrão: enquanto ninguém lança uma
-- data, o documento continua usando a data do requerimento. É independente
-- de decisao_data, que o sistema grava sozinho quando o requerimento é
-- autorizado / não autorizado.

alter table requerimentos_internos
  add column if not exists data_autorizacao date;
