
import { RegionalStats } from "../types";

/**
 * In a production app, this would fetch from a public API 
 * like WHO Global Health Observatory or a local Ministry of Health dataset.
 */
export const fetchRegionalIntelligence = async (region: string): Promise<RegionalStats> => {
  // Simulating an async fetch from a public dataset
  await new Promise(resolve => setTimeout(resolve, 800));

  const datasets: Record<string, RegionalStats> = {
    'Sub-Saharan Africa': {
      prevalentConditions: ['Malaria', 'Tuberculosis', 'Anemia'],
      outbreakAlerts: ['Cholera (Regional Spike)', 'Lassa Fever (Monitoring)'],
      lastUpdated: '2024-05-15',
      source: 'WHO AFRO / DHIS2 Integrated'
    },
    'Southeast Asia': {
      prevalentConditions: ['Dengue', 'Typhoid', 'Respiratory Infections'],
      outbreakAlerts: ['HFMD (Seasonal Peak)'],
      lastUpdated: '2024-05-20',
      source: 'SEARO Public Health Ledger'
    },
    'Default': {
      prevalentConditions: ['Seasonal Influenza', 'Gastroenteritis'],
      outbreakAlerts: [],
      lastUpdated: '2024-05-22',
      source: 'Global Health Monitor'
    }
  };

  return datasets[region] || datasets['Default'];
};
