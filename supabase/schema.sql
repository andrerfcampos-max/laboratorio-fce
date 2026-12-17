-- ============================================================================
-- SISTEMA DE MAPEAMENTO E INVENTÁRIO LABORATORIAL
-- Laboratório de Tecnologia de Alimentos — FCE / UnB
-- Autoria / Desenvolvimento: Farmacêutica Sarah Steffany
-- Banco de Dados: Supabase (PostgreSQL + RLS)
-- ============================================================================

-- 1. Tabela de Endereços Físicos (Setores, Armários, Bancadas, Prateleiras)
CREATE TABLE IF NOT EXISTS public.locations (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,           -- Ex: 'MIC-ARM01-P2'
  sector TEXT NOT NULL,                -- Ex: 'Microbiologia de Alimentos'
  furniture TEXT NOT NULL,             -- Ex: 'Armário 01 - Meios de Cultura'
  subdivision TEXT NOT NULL,           -- Ex: 'Prateleira 2'
  map_zone_id TEXT NOT NULL,           -- ID do bloco na Planta Baixa Interativa
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabela Unificada de Itens (Reagentes, Equipamentos e Vidrarias)
CREATE TABLE IF NOT EXISTS public.lab_items (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,           -- Ex: 'FCE-R-0001', 'FCE-E-0001', 'FCE-V-0001'
  category TEXT NOT NULL CHECK (category IN ('reagent', 'equipment', 'glassware')),
  name TEXT NOT NULL,                  -- Nome padronizado
  presentation TEXT,                   -- Ex: '500 g', '1 L', '25 mg', '220V'
  purity_or_brand TEXT,                -- Ex: 'PA', 'Puríssimo', 'Mettler Toledo'
  synonyms TEXT,                       -- Siglas, fórmulas, grafias alternativas (ex: 'KOH, Potassa')
  cas_number TEXT,                     -- Nº CAS para reagentes
  patrimony_unb TEXT,                  -- Nº Patrimônio UnB para equipamentos
  chemical_nature TEXT NOT NULL,       -- Ex: 'Meio de Cultura', 'Solvente Inflamável', 'Base Corrosiva'
  ghs_hazards TEXT[] DEFAULT '{}',     -- Ex: ARRAY['flammable', 'corrosive', 'toxic', 'irritant', 'oxidizer', 'environment']
  is_controlled BOOLEAN DEFAULT FALSE, -- Controlado PF / Exército
  quantity INTEGER NOT NULL DEFAULT 1, -- Quantidade de frascos ou unidades
  unit_label TEXT DEFAULT 'frasco(s)', -- 'frasco(s)', 'unidade(s)'
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'low_stock', 'maintenance', 'empty')),
  location_id TEXT NOT NULL REFERENCES public.locations(id) ON UPDATE CASCADE,
  storage_rule TEXT,                   -- Ex: 'Local seco, protegido da umidade (higroscópico)'
  expiration_date DATE,
  observations TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabela de Alertas Rápidos (Reportados por alunos, professores ou técnicos)
CREATE TABLE IF NOT EXISTS public.lab_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id TEXT NOT NULL REFERENCES public.lab_items(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  item_code TEXT NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('low_stock', 'empty', 'damaged_label', 'defect', 'other')),
  message TEXT NOT NULL,
  reporter_name TEXT DEFAULT 'Usuário do Laboratório',
  reporter_role TEXT DEFAULT 'Aluno / Pesquisador',
  resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Políticas de Segurança (Row Level Security - RLS)
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_alerts ENABLE ROW LEVEL SECURITY;

-- Consulta aberta para qualquer usuário com o link/QR Code do laboratório
CREATE POLICY "Leitura publica de enderecos" ON public.locations FOR SELECT USING (true);
CREATE POLICY "Leitura publica de itens" ON public.lab_items FOR SELECT USING (true);
CREATE POLICY "Leitura publica de alertas" ON public.lab_alerts FOR SELECT USING (true);

-- Qualquer usuário do laboratório pode reportar um alerta (frasco acabando / defeito)
CREATE POLICY "Criacao publica de alertas" ON public.lab_alerts FOR INSERT WITH CHECK (true);

-- Apenas usuários autenticados (Técnica de Laboratório / Professores) podem editar o estoque
CREATE POLICY "Gestao autenticada de enderecos" ON public.locations FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Gestao autenticada de itens" ON public.lab_items FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Gestao autenticada de alertas" ON public.lab_alerts FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Exclusao autenticada de alertas" ON public.lab_alerts FOR DELETE USING (auth.role() = 'authenticated');
