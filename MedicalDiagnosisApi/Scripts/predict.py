import tensorflow as tf
import numpy as np
from PIL import Image
import sys
import json

# Arguments
image_path = sys.argv[1]
model_path = sys.argv[2]

# Load model
model = tf.keras.models.load_model(model_path)

# Classes
class_names = [
    "Glioma",
    "Meningioma",
    "No Tumor",
    "Pituitary"
]

# Load image
image = Image.open(image_path).convert("RGB")
image = image.resize((224, 224))

# IMPORTANT: no /255 because your model was trained without it
img = np.array(image)
img = np.expand_dims(img, axis=0)

# Predict
prediction = model.predict(img, verbose=0)

index = int(np.argmax(prediction))
confidence = float(np.max(prediction) * 100)

# Return JSON only
print(json.dumps({
    "prediction": class_names[index],
    "confidence": round(confidence, 2)
}))