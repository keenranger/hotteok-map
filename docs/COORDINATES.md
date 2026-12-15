# Coordinate provenance

Reviewed on 2026-12-15. The 13 published records use OpenStreetMap coordinates, copyright OpenStreetMap contributors, licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The dataset is available in [shops.json](../src/data/shops.json). Business names, addresses and short menu facts have separate public `sourceUrl` references; those links do not identify the coordinate provider.

`exact` means a matching named OSM point of interest. It is not a guarantee of entrance location or current operation. `approximate` means a building, market or road reference, with the caveats below. Approximate records open an address search on Kakao Map rather than directions to the estimated coordinates. The UI labels these records and asks visitors to verify the address.

| Record ID | Basis | Precision |
| --- | --- | --- |
| `gunsan-jungdong-hotteok` | Length midpoint of Seorae-ro, [OSM way 37067312](https://www.openstreetmap.org/way/37067312). No matching vendor POI or house number. Road spans 664 m; uncertainty radius about 331 m. | approximate |
| `cheongju-jjoljjol-hotteok` | Matching named restaurant, [OSM node 12458919392](https://www.openstreetmap.org/node/12458919392). | exact |
| `seoul-mangwon-hunhun-hotteok` | Same building address, [node 12073432773](https://www.openstreetmap.org/node/12073432773) and [node 13946954905](https://www.openstreetmap.org/node/13946954905); other businesses occupy the tagged points. | approximate |
| `busan-dongnae-singane-hotteok` | Length midpoint of Chungnyeol-daero 249beon-gil, [OSM way 166558069](https://www.openstreetmap.org/way/166558069). No matching vendor POI or house number. Road spans 339 m; uncertainty radius about 169 m. | approximate |
| `seoul-samcheong-hotteok` | Matching named POI, [OSM way 426709960](https://www.openstreetmap.org/way/426709960). | exact |
| `seoul-wangsimni-sammat-hoddeok` | Nominatim matching named POI, with house number 26 matching the public address. | exact |
| `seoul-mokdong-chapssal-hotteok` | Nominatim point for a different POI at the same house number 61; building-level reference. | approximate |
| `seoul-namdaemun-yachae-hotteok` | Nominatim point at the same house number 12; the market-entrance stall may be tens of metres away. | approximate |
| `seoul-gwangjang-ssukjamae-chapssal-hotteok` | Nominatim point for a different POI at the same house number 2; building-level reference. | approximate |
| `seoul-namdaemun-kimjinho-hotteok` | Representative point of Namdaemunsijang 2ga-gil; house number not matched. | approximate |
| `seoul-sillim-sinwon-hotteok` | Sinwon Market polygon centre, [OSM way 1043703849](https://www.openstreetmap.org/way/1043703849). The street representative point was about 550 m away, so the market centre was used. Verify the stall inside the market. | approximate |
| `seoul-ahyeon-seoul-hotteok` | Representative point of Gullebang-ro 7-gil; house number not matched. | approximate |
| `sokcho-nampodong-chapssal-ssiat-hotteok` | Representative point of Subok-ro 187beon-gil; house number not matched. | approximate |

The Daejeon Banchan Hotteok candidate was removed: the OSM road covered about 6.2 km, with estimated uncertainty over 2 km. Coordinates from the Korea Tourism Organization detail responses were replaced rather than redistributed; KTO pages remain business-information references for four records.

Coordinates were researched using small OSM API/Overpass/Nominatim requests outside the app. There are no runtime geocoding requests, bulk downloads or offline tile caches. A contributor's report is not a verified coordinate record; moderators must review its evidence and precision before updating this dataset.
