import { z } from 'zod';

/*
 * The only part that talks to the image service. A batch service would take
 * its place here: a request and its answer are plain data.
 */

export type PictureRequest = {
  prompt: string;
  /** JPEGs, in the order in which the prompt names them. */
  pictures: Buffer[];
  /** Width to height, such as 9:16. */
  shape: string;
};

export type PictureAnswer = { cost: number; image: Buffer | null };

const Answer = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          images: z
            .array(z.object({ image_url: z.object({ url: z.string() }) }))
            .optional(),
        }),
      })
    )
    .min(1),
  usage: z.object({ cost: z.number() }),
});

/**
 * Asks a model at OpenRouter. Run with NODE_USE_ENV_PROXY=1 behind a proxy.
 */
export const askImageModel = async (
  model: string,
  { prompt, pictures, shape }: PictureRequest
): Promise<PictureAnswer> => {
  const response = await fetch(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        // In a cloud session the network puts the real key in.
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? 'none'}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        modalities: ['image', 'text'],
        usage: { include: true },
        image_config: { aspect_ratio: shape, image_size: '2K' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              ...pictures.map((jpeg) => ({
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${jpeg.toString('base64')}`,
                },
              })),
            ],
          },
        ],
      }),
    }
  );
  if (!response.ok) {
    throw new Error(`OpenRouter ${response.status}: ${await response.text()}`);
  }
  const { choices, usage } = Answer.parse(await response.json());
  const url = choices[0]!.message.images?.[0]?.image_url.url;
  return {
    cost: usage.cost,
    image: url ? Buffer.from(url.split(',')[1]!, 'base64') : null,
  };
};
