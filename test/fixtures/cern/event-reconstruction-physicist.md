# Event Reconstruction Physicist

- Reference: EP-FCC-2026-166-GRAP
- Location: Geneva, Switzerland
- Application deadline: 13/11/2026 at 23:59 (Geneva Time)
- Apply: https://jobs.smartrecruiters.com/oneclick-ui/company/CERN/publication/2891c225-62cb-4014-97e6-cff62d920d89?dcr_ci=CERN

## What you'll do

The next generation of experiments, the HL-LHC upgrade of CMS and the Future Circular Collider, needs event reconstruction that is fast, accurate and portable across CPUs and GPUs. Every reconstruction algorithm and every machine-learning model is trained and judged against the simulation truth. Today that truth is stored in static, detector-specific objects. Each object is pre-grouped for one purpose, it cannot be navigated, and it separates calorimeter truth from tracker truth.

CERN has built a prototype that replaces them. It is one navigable, event-level graph of the generator and simulation history, with calorimeter and tracker hit indices on top. Reconstruction code then reasons in terms of stable physics abstractions: particles, vertices, decay branches and hits.

You will make this the truth model of the future. You will generalise the prototype into an experiment-independent library, you will bring it into the FCC software stack, and you will use it to build the next reconstruction: graph algorithms and modern machine learning for clustering, particle flow and particle identification, and reliable matching between reconstructed objects and truth. You will join the EP-FCC group, and you will work on both CMS and FCC-ee.

## Your responsibilities
- Generalise the CMS MC-truth graph into a detector-independent and experiment-independent library. Separate the graph data model, the navigation API and the hit index from the experiment data-format bindings.
- Develop the bindings. Keep the CMSSW binding working, and add a binding for the FCC stack (Key4hep, EDM4hep, Gaudi), so that both experiments build the same graph from their own simulation output.
- Extend the data model. Add multi-surface boundary crossings, sparse association storage, and a reduced hit-index layout. Handle pileup consistently.
- Develop the reconstruction-to-truth association. Extend the adaptive branch associator, which selects the truth level that best matches a reconstructed object, and validate it on merged topologies such as converted photons, bremsstrahlung and early hadronic interactions.
- Define what is reconstructible. Derive it from the truth graph and the detector description, using cell granularity, energy and time resolution, readout thresholds and two-object separation.
- Apply portable graph algorithms and advanced machine learning, for example graph neural networks and transformers, to reconstruction tasks in CMS (HGCAL and TICL) and in FCC detectors: clustering, linking, particle flow and particle identification.
- Build the training datasets and the labels from the truth graph. Define the metrics, calibrate the model outputs, and check the model before it feeds reconstruction.
- Contribute the code to the official repositories of CMS and of the FCC software stack, with unit tests, documentation and code review.
- Present the results in CMS and FCC meetings, in software forums and in publications.
- This role includes team supervision responsibilities.

## Your profile
- Demonstrated experience with modern C++ in a large, shared and peer-reviewed codebase, for example CMSSW, Gaudi or Key4hep.
- Demonstrated experience with time-aware event reconstruction and detector simulation in a high-energy physics experiment.
- Demonstrated experience with heterogeneous and portable computing, for example Alpaka, SYCL, CUDA or HIP.
- Experience with Python and with at least one machine-learning framework, preferably PyTorch.
- Experience with graph and clustering algorithms.
- Experience with git, code review and continuous integration.
- A Master's Degree or a PhD in Physics, Computer Science, Applied Mathematics or a related field.

## Your skills
- C++20.
- Clustering, event reconstruction.
- Detector simulation.
- Particle flow.
- CMSSW, Key4hep.
- Heterogeneous computing.
- Spoken and written English, with a commitment to learn French.

## Conditions
- Ideal start date: 01/01/2027
- Contract duration (in months): 24
- Job flexibility: Hybrid
- Team supervision
- Medical hazard: Shift work
- Given the occupational health risks associated with this position, the selected candidate must obtain medical clearance before a contract offer is confirmed.
- Participation in a regular stand-by duty, including nights, Sundays and official holidays.
- Work during nights, Sundays and official holidays.
