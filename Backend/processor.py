import cv2 
import os

def process_receipt(image_path: str):
    print("Reading image")
    img = cv2.imread(image_path) # not using gray scale here, more flexible later on, imread will close the file immediately, wont lock out imwrite
    if img is None:
        return False
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) # convert it into gray manually here
    cv2.imwrite(image_path, gray) # overwrite original file with gray
    print("image overriden")
    return True

