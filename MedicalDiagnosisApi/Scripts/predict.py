import json
import sys
import numpy as np
from PIL import Image, UnidentifiedImageError
import tensorflow as tf


CLASS_NAMES = [
    "Glioma",
    "Meningioma",
    "No Tumor",
    "Pituitary",
]


def main() -> None:
    if len(sys.argv) < 3:
        sys.stderr.write("Usage: predict.py <image_path> <model_path>\n")
        sys.exit(1)

    image_path = sys.argv[1]
    model_path = sys.argv[2]

    try:
        # Load model
        model = tf.keras.models.load_model(model_path)

        # Load and preprocess image
        with Image.open(image_path) as raw_image:
            image = raw_image.convert("RGB")
            image = image.resize((224, 224))

        # IMPORTANT: no /255 because the model was trained without it
        img = np.array(image)
        img = np.expand_dims(img, axis=0)

        # Predict
        prediction = model.predict(img, verbose=0)
        probs = np.asarray(prediction[0], dtype=float)

        if probs.shape[0] != len(CLASS_NAMES):
            sys.stderr.write(
                f"Unexpected model output shape: expected {len(CLASS_NAMES)} classes, got {probs.shape[0]}.\n"
            )
            sys.exit(1)

        index = int(np.argmax(probs))
        confidence = float(probs[index] * 100.0)

        probabilities = [
            {
                "label": CLASS_NAMES[i],
                "probability": round(float(probs[i] * 100.0), 2),
            }
            for i in range(len(CLASS_NAMES))
        ]

        # Return JSON only on stdout
        print(
            json.dumps(
                {
                    "prediction": CLASS_NAMES[index],
                    "confidence": round(confidence, 2),
                    "probabilities": probabilities,
                }
            )
        )
    except UnidentifiedImageError:
        sys.stderr.write("The uploaded file could not be decoded as a valid image.\n")
        sys.exit(1)
    except Exception as exc:
        sys.stderr.write(f"Inference failed: {exc}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()