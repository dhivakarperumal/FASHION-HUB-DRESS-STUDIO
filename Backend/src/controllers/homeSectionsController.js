import {
  getHomeSections,
  saveHomeSections,
} from "../modules/homeSectionsModule.js";

export async function getHomeSectionsHandler(_request, response) {
  try {
    return response.json(await getHomeSections());
  } catch (error) {
    console.error("Could not load homepage sections:", error);
    return response.status(500).json({ message: "Could not load homepage sections." });
  }
}

export async function saveHomeSectionsHandler(request, response) {
  try {
    const sections = await saveHomeSections(request.body?.sections);
    return response.json(sections);
  } catch (error) {
    console.error("Could not save homepage sections:", error);
    return response.status(500).json({ message: "Could not save homepage sections." });
  }
}
