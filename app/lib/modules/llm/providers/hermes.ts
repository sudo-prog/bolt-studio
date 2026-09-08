import { BaseProvider, getOpenAILikeModel } from '~/lib/modules/llm/base-provider';
import type { ModelInfo } from '~/lib/modules/llm/types';
import type { IProviderSetting } from '~/types/model';
import type { LanguageModelV1 } from 'ai';
import { logger } from '~/utils/logger';

interface OmniRouteModel {
  id: string;
  name?: string;
  context_length?: number;
  owned_by?: string;
  type?: string;
  status?: string;
}

interface OmniRouteModelsResponse {
  data: OmniRouteModel[];
}

/**
 * Hermes — OmniRoute free-tier LLM gateway.
 *
 * Hermes is a Vibe Studio provider that fronts the local OmniRoute gateway
 * (default: http://localhost:20128/v1). OmniRoute proxies free-tier models
 * from OpenRouter, Mistral, Groq, and others through a single OpenAI-compatible
 * endpoint, so chat works out of the box with no user configuration.
 *
 * Models are statically declared below (the 14 free models most commonly used
 * in Vibe Studio). If OmniRoute exposes additional models, the user can switch
 * to OpenAILike to dynamically discover them.
 */
export default class HermesProvider extends BaseProvider {
  name = 'Hermes';
  getApiKeyLink = 'https://github.com/just-every/hermes-agent';
  labelForGetApiKey = 'Get OmniRoute';

  config = {
    baseUrl: 'http://localhost:20128/v1',
    apiTokenKey: 'HERMES_API_KEY',
  };

  async getDynamicModels(
    apiKeys?: Record<string, string>,
    settings?: IProviderSetting,
    serverEnv: Record<string, string> = {},
  ): Promise<ModelInfo[]> {
    const { baseUrl, apiKey } = this.getProviderBaseUrlAndKey({
      apiKeys,
      providerSettings: settings,
      serverEnv,
      defaultBaseUrlKey: 'HERMES_BASE_URL',
      defaultApiTokenKey: 'HERMES_API_KEY',
    });

    if (!baseUrl) {
      return [];
    }

    try {
      const response = await fetch(`${baseUrl}/models`, {
        headers: {
          Authorization: `Bearer ${apiKey || 'no-key-required'}`,
        },
        signal: this.createTimeoutSignal(10_000),
      });

      if (!response.ok) {
        logger.info(`${this.name}: Could not fetch /models (HTTP ${response.status}), using static models`);
        return [];
      }

      const res = (await response.json()) as OmniRouteModelsResponse;
      const dynamicModels: ModelInfo[] = [];

      for (const model of res.data) {
        // Only include free models:
        // - auto/* virtual combos (dynamic free model selection)
        // - openrouter/*:free models
        // - free-stack, multi-provider-free* combos
        const id = model.id;
        if (
          id.startsWith('auto/') ||
          id.startsWith('free-stack') ||
          id.startsWith('multi-provider-free') ||
          (id.startsWith('openrouter/') && id.endsWith(':free'))
        ) {
          const contextLength = model.context_length ?? 128000;
          dynamicModels.push({
            name: id,
            label: model.name || id,
            provider: 'Hermes',
            maxTokenAllowed: Math.min(contextLength, 64000),
          });
        }
      }

      logger.info(`${this.name}: Discovered ${dynamicModels.length} free models from OmniRoute`);
      return dynamicModels;
    } catch (error) {
      logger.info(`${this.name}: Could not fetch dynamic models, using static list`, error);
      return [];
    }
  }

  staticModels: ModelInfo[] = [
    {
      name: 'auto/coding:free',
      label: 'Coding Free (auto)',
      provider: 'Hermes',
      maxTokenAllowed: 8000,
    },
    {
      name: 'auto/best-free',
      label: 'Best Free (auto)',
      provider: 'Hermes',
      maxTokenAllowed: 8000,
    },
    {
      name: 'auto/best-fast:free',
      label: 'Best Fast (free)',
      provider: 'Hermes',
      maxTokenAllowed: 8000,
    },
    {
      name: 'auto/best-reasoning:free',
      label: 'Best Reasoning (free)',
      provider: 'Hermes',
      maxTokenAllowed: 8000,
    },
    {
      name: 'qwen/qwen-2.5-coder-32b-instruct:free',
      label: 'Qwen 2.5 Coder 32B',
      provider: 'Hermes',
      maxTokenAllowed: 32000,
    },
    {
      name: 'deepseek/deepseek-chat-v3:free',
      label: 'DeepSeek Chat V3',
      provider: 'Hermes',
      maxTokenAllowed: 64000,
    },
    {
      name: 'deepseek/deepseek-r1:free',
      label: 'DeepSeek R1',
      provider: 'Hermes',
      maxTokenAllowed: 64000,
    },
    {
      name: 'meta-llama/llama-3.3-70b-instruct:free',
      label: 'Llama 3.3 70B',
      provider: 'Hermes',
      maxTokenAllowed: 128000,
    },
    {
      name: 'meta-llama/llama-3.2-11b-vision-instruct:free',
      label: 'Llama 3.2 11B Vision',
      provider: 'Hermes',
      maxTokenAllowed: 128000,
    },
    {
      name: 'google/gemini-2.0-flash-exp:free',
      label: 'Gemini 2.0 Flash',
      provider: 'Hermes',
      maxTokenAllowed: 1000000,
    },
    {
      name: 'mistralai/mistral-7b-instruct:free',
      label: 'Mistral 7B',
      provider: 'Hermes',
      maxTokenAllowed: 32000,
    },
    {
      name: 'nousresearch/hermes-3-llama-3.1-405b:free',
      label: 'Hermes 3 405B',
      provider: 'Hermes',
      maxTokenAllowed: 128000,
    },
    {
      name: 'openchat/openchat-7b:free',
      label: 'OpenChat 7B',
      provider: 'Hermes',
      maxTokenAllowed: 8000,
    },
    {
      name: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
      label: 'Dolphin Mistral 24B Venice',
      provider: 'Hermes',
      maxTokenAllowed: 32000,
    },
  ];

  getModelInstance(options: {
    model: string;
    serverEnv: Env;
    apiKeys?: Record<string, string>;
    providerSettings?: Record<string, IProviderSetting>;
  }): LanguageModelV1 {
    const { model, serverEnv, apiKeys, providerSettings } = options;
    const envRecord = this.convertEnvToRecord(serverEnv);

    const { baseUrl, apiKey } = this.getProviderBaseUrlAndKey({
      apiKeys,
      providerSettings: providerSettings?.[this.name],
      serverEnv: envRecord,
      defaultBaseUrlKey: 'HERMES_BASE_URL',
      defaultApiTokenKey: 'HERMES_API_KEY',
    });

    if (!baseUrl) {
      throw new Error(`Missing configuration for ${this.name} provider: baseUrl is required`);
    }

    return getOpenAILikeModel(baseUrl, apiKey || 'no-key-required', model);
  }
}
